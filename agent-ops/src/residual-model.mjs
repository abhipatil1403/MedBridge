import { z } from 'zod';
import { digest } from './review-renewal.mjs';

export const RESIDUAL_VERSION = 'residual-approval/1';
const id = z.string().regex(/^[a-zA-Z0-9_.:-]{1,80}$/).refine(value=>value!=='__proto__','Reserved identifier');
export const resourceAmount=(uses,key)=>Object.hasOwn(uses,key)?uses[key]:0;
const amount = z.number().int().min(0).max(1_000_000_000);
const ids = z.array(id).max(64);
const uses = z.record(id, amount);
const json = z.json();
const grant = z.object({ binding: z.string().regex(/^[a-f0-9]{64}$/), epoch: amount,
  reviewer: z.string().min(1).max(200), expiresAt: z.number().finite(), consumed: z.boolean() }).strict();
const action = z.object({ id, effect: json, evidenceKeys: z.array(z.string().min(1).max(100)).max(64).default([]),
  guards: z.array(z.object({ key: z.string().min(1).max(100), value: json }).strict()).max(32).default([]),
  requires: ids.default([]), anyOf: ids.default([]), uses: uses.default({}), goals: ids.default([]),
  reviewable: z.boolean().default(true), enabled: z.boolean().default(true), effort: amount.default(1),
  grant: grant.nullable().default(null) }).strict();
export const residualSchema = z.object({ version: z.literal(RESIDUAL_VERSION), id,
  now: z.number().finite().min(0), authority: z.object({ epoch: amount, active: z.boolean() }).strict(),
  facts: z.record(z.string(), json),
  actions: z.array(action).max(64),
  resources: z.array(z.object({ id, limit: amount, used: amount.default(0) }).strict()).max(64),
  goals: z.array(z.object({ id, weight: amount }).strict()).max(64),
  reviews: z.array(z.object({ id, actions: ids.min(1), cost: amount }).strict()).max(16),
  mutex: z.array(z.object({ id, actions: ids.min(2) }).strict()).max(32).default([]),
  history: z.array(z.object({ occurrenceId: id, actionId: id,
    status: z.enum(['unknown', 'confirmed', 'no_effect']), effect: json,
    uses, goals: ids }).strict()).max(64).default([]),
}).strict();
const unique = (values, label) => {
  if (new Set(values).size !== values.length) throw Error('Duplicate ' + label);
};

export function parseResidual(input) {
  const w = residualSchema.parse(input);
  // Also rejects non-finite/non-JSON values recursively, including sparse arrays.
  digest(w);
  for (const field of ['actions', 'resources', 'goals', 'reviews', 'mutex']) unique(w[field].map(x => x.id), field);
  unique(w.history.map(x => x.occurrenceId), 'occurrence');
  const actions = new Map(w.actions.map(a => [a.id, a]));
  const resources = new Set(w.resources.map(r => r.id)), goals = new Set(w.goals.map(g => g.id));
  const requireIds = (values, allowed, label) => {
    unique(values, label);
    if (values.some(x => !allowed.has(x))) throw Error('Unknown ' + label);
  };
  for (const a of w.actions) {
    requireIds(a.requires, actions, 'dependency'); requireIds(a.anyOf, actions, 'alternative dependency');
    requireIds(a.evidenceKeys, new Set(a.evidenceKeys), 'evidence key');
    requireIds(Object.keys(a.uses), resources, 'resource'); requireIds(a.goals, goals, 'goal');
  }
  for (const r of [...w.reviews, ...w.mutex]) requireIds(r.actions, actions, 'scope action');
  for (const h of w.history) {
    if (!actions.has(h.actionId)) throw Error('History action must remain in the workflow');
    requireIds(Object.keys(h.uses), resources, 'historical resource'); requireIds(h.goals, goals, 'historical goal');
  }
  for (const a of w.actions) {
    if (w.history.filter(h => h.actionId === a.id && h.status !== 'no_effect').length > 1)
      throw Error('Multiple unresolved or confirmed occurrences for one action');
  }
  if (w.history.filter(h => h.status === 'unknown').length > 8) throw Error('At most eight unknown outcomes are supported');
  const seen = new Set(), visiting = new Set(), ordered = [];
  const visit = name => {
    if (visiting.has(name)) throw Error('Residual workflow must be acyclic');
    if (seen.has(name)) return;
    visiting.add(name);
    for (const p of [...actions.get(name).requires, ...actions.get(name).anyOf]) visit(p);
    visiting.delete(name); seen.add(name); ordered.push(name);
  };
  for (const a of [...w.actions].sort((a,b) => a.id.localeCompare(b.id))) visit(a.id);
  return { w, actions, order: ordered };
}

// Approval binds exact consequences, material evidence and declared constraints.
// This calculates a disclosure digest, never a human signature or permission.
export function residualBinding(w, a) {
  return digest({ version: RESIDUAL_VERSION, workflowId: w.id, epoch: w.authority.epoch, action: {
    id: a.id, effect: a.effect, evidenceKeys: a.evidenceKeys, guards: a.guards,
    requires: a.requires, anyOf: a.anyOf, uses: a.uses, goals: a.goals,
  }, evidence: Object.fromEntries([...new Set([...a.evidenceKeys, ...a.guards.map(g => g.key)])].sort()
    .map(k => [k, Object.hasOwn(w.facts,k) ? {value:w.facts[k]} : {missing:true}])),
    limits: w.resources.filter(r => Object.hasOwn(a.uses,r.id)).map(r => ({id:r.id,limit:r.limit})),
    mutex: w.mutex.filter(m => m.actions.includes(a.id)),
  });
}

export function grantCurrent(w, a) {
  const g = a.grant;
  return !!(w.authority.active && g && g.reviewer && !g.consumed && g.epoch === w.authority.epoch &&
    g.expiresAt > w.now && g.binding === residualBinding(w,a));
}

export function eligible(w, a) {
  return w.authority.active && a.enabled && a.evidenceKeys.every(k => Object.hasOwn(w.facts,k)) &&
    a.guards.every(g => Object.hasOwn(w.facts,g.key) && digest(w.facts[g.key]) === digest(g.value));
}

export function worlds(w) {
  const unknown = w.history.filter(h => h.status === 'unknown');
  return Array.from({length: 2 ** unknown.length}, (_, mask) =>
    unknown.filter((_,i) => mask & 2 ** i).map(h => h.occurrenceId));
}

export function historical(w, world) {
  const present = new Set(world);
  return w.history.filter(h => h.status === 'confirmed' || h.status === 'unknown' && present.has(h.occurrenceId));
}

// Finite-world semantics used by the planner/checker. Research has a separate
// interpreter and brute-force oracle rather than using this as ground truth.
export function evaluateContinuation(w, selected, world) {
  const present = historical(w,world), done = new Set(present.map(h => h.actionId));
  const goals = new Set(present.flatMap(h => h.goals));
  const oldGoals = new Set(w.history.filter(h => h.status === 'confirmed').flatMap(h => h.goals));
  const usage = Object.fromEntries(w.resources.map(r => [r.id,r.used]));
  for (const h of present) for (const [r,n] of Object.entries(h.uses)) usage[r] += n;
  for (const name of selected) {
    const a = w.actions.find(x => x.id === name);
    if (!a || !eligible(w,a)) return {safe:false,reason:'eligibility'};
    if (w.history.some(h => h.actionId === name && h.status !== 'no_effect') || done.has(name))
      return {safe:false,reason:'occurrence replay'};
    if (a.requires.some(p => !done.has(p)) || a.anyOf.length && !a.anyOf.some(p => done.has(p)))
      return {safe:false,reason:'dependency'};
    done.add(name);
    for (const g of a.goals) goals.add(g);
    for (const [r,n] of Object.entries(a.uses)) usage[r] += n;
  }
  if (w.resources.some(r => usage[r.id] > r.limit)) return {safe:false,reason:'resource limit'};
  if (w.mutex.some(m => m.actions.filter(a => done.has(a)).length > 1)) return {safe:false,reason:'exclusive branch'};
  const progress = w.goals.filter(g => goals.has(g.id) && !oldGoals.has(g.id)).reduce((n,g) => n+g.weight,0);
  return {safe:true,progress,usage};
}

// Every non-additive relationship joins its members. Historical uses/goals are
// included even when the current action's payload or resource use changed.
export function residualComponents(w) {
  const parent = new Map(w.actions.map(a => [a.id,a.id]));
  const root = id => { while(parent.get(id)!==id) id=parent.get(id); return id; };
  const join = ids => { if(ids.length) for(const id of ids) parent.set(root(id),root(ids[0])); };
  for(const a of w.actions) join([a.id,...a.requires,...a.anyOf]);
  for(const m of [...w.mutex,...w.reviews]) join(m.actions);
  for(const r of w.resources) join(w.actions.filter(a => Object.hasOwn(a.uses,r.id) ||
    w.history.some(h => h.actionId===a.id && Object.hasOwn(h.uses,r.id))).map(a=>a.id));
  for(const g of w.goals) join(w.actions.filter(a => a.goals.includes(g.id) ||
    w.history.some(h => h.actionId===a.id && h.goals.includes(g.id))).map(a=>a.id));
  const groups = new Map();
  for(const a of w.actions) {const r=root(a.id);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(a.id);}
  return [...groups.values()].map(names => {
    const members = new Set(names), actions=w.actions.filter(a=>members.has(a.id));
    const history=w.history.filter(h=>members.has(h.actionId));
    const resourceIds=new Set([...actions.flatMap(a=>Object.keys(a.uses)),...history.flatMap(h=>Object.keys(h.uses))]);
    const goalIds=new Set([...actions.flatMap(a=>a.goals),...history.flatMap(h=>h.goals)]);
    const keys=new Set(actions.flatMap(a=>[...a.evidenceKeys,...a.guards.map(g=>g.key)]));
    return {...w, actions:actions.map(a=>({...a,grant:grantCurrent(w,a)?a.grant:null})),
      // Raw clock is replaced by grant validity; an expiry transition changes
      // the component key, while a harmless tick does not flush every cache.
      now:0, facts:Object.fromEntries(Object.entries(w.facts).filter(([k])=>keys.has(k))),
      resources:w.resources.filter(r=>resourceIds.has(r.id)),goals:w.goals.filter(g=>goalIds.has(g.id)),
      reviews:w.reviews.filter(r=>r.actions.some(a=>members.has(a))),
      mutex:w.mutex.filter(m=>m.actions.some(a=>members.has(a))),history,
    };
  }).sort((a,b)=>a.actions[0].id.localeCompare(b.actions[0].id));
}
