import { createHash } from "node:crypto";

export const REVIEW_POLICY_VERSION = "review-renewal/1";
export function canonical(value) {
  if (value === null || typeof value === "boolean" || typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + Array.from(value,canonical).join(",") + "]";
  if (value && Object.getPrototypeOf(value) === Object.prototype)
    return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  throw Error("Contracts require finite JSON values; missing data is not null.");
}
export const digest = value => createHash("sha256").update(canonical(value)).digest("hex");
const unique = values => [...new Set(values)].sort();
function fact(facts, key) {
  if (!Object.hasOwn(facts, key)) throw Error("Missing evidence: " + key);
  return facts[key];
}
function projection(facts, keys) {
  return Object.fromEntries(unique(keys).map(key => [key, fact(facts, key)]));
}
export function predicateKeys(p, depth = 0) {
  if (depth > 32) throw Error("Predicate is too deeply nested");
  if (!p || typeof p !== "object") throw Error("Invalid predicate");
  if (["all", "any"].includes(p.op)) {
    if (!Array.isArray(p.args) || !p.args.length || p.args.length > 100) throw Error("Invalid predicate branches");
    return unique(p.args.flatMap(arg => predicateKeys(arg, depth + 1)));
  }
  if (p.op === "not") return predicateKeys(p.arg, depth + 1);
  if (p.op === "sum_lte") {
    if (!Array.isArray(p.keys) || !p.keys.length || p.keys.length > 100 || p.keys.some(k => typeof k !== "string")) throw Error("Invalid sum inputs");
    return unique([...p.keys, ...(p.limitKey ? [p.limitKey] : [])]);
  }
  if (["eq", "in", "lte", "gte", "exists"].includes(p.op) && typeof p.key === "string") return [p.key];
  throw Error("Unsupported predicate: " + p.op);
}
export function evaluatePredicate(p, facts) {
  // Read every declared input, including inputs in a short-circuited branch.
  projection(facts, predicateKeys(p));
  if (p.op === "all") return p.args.every(x => evaluatePredicate(x, facts));
  if (p.op === "any") return p.args.some(x => evaluatePredicate(x, facts));
  if (p.op === "not") return !evaluatePredicate(p.arg, facts);
  if (p.op === "sum_lte") {
    const values = p.keys.map(k => fact(facts, k)), limit = p.limitKey ? fact(facts, p.limitKey) : p.limit;
    if (![...values, limit].every(v => typeof v === "number" && Number.isFinite(v))) throw Error("Numeric evidence required");
    return values.reduce((a,b) => a+b,0) <= limit;
  }
  const value = fact(facts, p.key);
  if (p.op === "exists") return value !== null;
  if (p.op === "eq") return digest(value) === digest(p.value);
  if (p.op === "in") return p.values.some(v => digest(value) === digest(v));
  if (![value, p.value].every(v => typeof v === "number" && Number.isFinite(v))) throw Error("Numeric evidence required");
  return p.op === "lte" ? value <= p.value : value >= p.value;
}
export function validateWorkflow(w) {
  if (!Array.isArray(w.actions) || !w.facts || w.actions.length > 5000) throw Error("Invalid or oversized workflow");
  canonical(w.facts);
  const actions = new Map(w.actions.map(a => [a.id,a]));
  if (actions.size !== w.actions.length || w.actions.some(a => typeof a.id !== "string" || !a.id)) throw Error("Action IDs must be unique");
  const visiting = new Set(), done = new Set();
  function visit(id) {
    if (visiting.has(id)) throw Error("Computation dependency cycle");
    if (done.has(id)) return;
    const a = actions.get(id); if (!a) throw Error("Missing action dependency: " + id);
    if (!Array.isArray(a.computeKeys) || !Array.isArray(a.reviewKeys)) throw Error("Declare computation and review dependencies");
    canonical(a.effect); visiting.add(id);
    for (const parent of a.parents || []) visit(parent);
    visiting.delete(id); done.add(id);
  }
  for (const id of actions.keys()) visit(id);
  const constraintIds = new Set();
  for (const c of w.constraints || []) {
    if (constraintIds.has(c.id)) throw Error("Constraint IDs must be unique");
    constraintIds.add(c.id);
    if (!c.id || !c.actions?.length || c.actions.some(id => !actions.has(id))) throw Error("Invalid shared constraint");
    predicateKeys(c.predicate);
  }
  return actions;
}
function bindings(w, a, index) {
  const members = new Set([a.id]), constraints = [];
  // Connected evidence cohorts, including transitive links, have one scope.
  let expanded=true;
  while(expanded){expanded=false;for(const c of w.constraints||[]){
    if(!constraints.includes(c)&&c.actions.some(id=>members.has(id))){constraints.push(c);for(const id of c.actions)members.add(id);expanded=true;}
  }}
  const reviewKeys = [...a.reviewKeys];
  const groups = constraints.map(c => {
    reviewKeys.push(...predicateKeys(c.predicate));
    return { id:c.id, predicate:c.predicate,
      members: unique(c.actions).map(id => {
        const member = index.get(id);
        // A joint approval sees the exact member effects and material evidence.
        return {id, effect:member.effect, evidence:projection(w.facts,member.reviewKeys),
          computation:projection(w.facts,member.computeKeys),guards:member.guards||[],
          eligible:(member.guards||[]).every(p=>evaluatePredicate(p,w.facts))};
      }) };
  }).sort((a,b)=>a.id.localeCompare(b.id));
  return {
    effect: digest(a.effect),
    compute: digest({evidence:projection(w.facts,a.computeKeys), parents:(a.parents||[]).map(id=>({id,effect:index.get(id).effect}))}),
    review: digest({evidence:projection(w.facts,reviewKeys),guards:a.guards||[],groups,policy:w.policyVersion||REVIEW_POLICY_VERSION}),
    constraints,
    members:[...members].map(id=>index.get(id)),
  };
}
export function prepareWorkflow(input) {
  const w=structuredClone(input), index=validateWorkflow(w);
  for(const a of w.actions) {
    const b=bindings(w,a,index);
    a.prepared={effect:b.effect,compute:b.compute};
    a.approval=null;
  }
  return w;
}
export function reviewRenewal(w, {now=Date.now()}={}) {
  if(!Number.isFinite(now))throw Error("A finite current time is required");
  const index=validateWorkflow(w), result=new Map(), computed=new Map();
  for(const a of w.actions) {
    const r={id:a.id,regenerate:false,reviewRequired:false,revalidate:[],blocked:false,reasons:[]};
    try {
      const b=bindings(w,a,index); computed.set(a.id,b);
      r.regenerate=!a.prepared || a.prepared.compute!==b.compute || a.prepared.effect!==b.effect;
      r.reviewRequired=!a.approval || !a.approval.reviewer || !Number.isFinite(a.approval.expiresAt) || a.approval.effect!==b.effect || a.approval.review!==b.review || a.approval.consumed || a.approval.expiresAt<=now;
      for(const guard of a.guards||[]) {
        r.revalidate.push(...predicateKeys(guard));
        if(!evaluatePredicate(guard,w.facts)) {r.blocked=true;r.reasons.push("Guard no longer holds");}
      }
      for(const c of b.constraints) {
        r.revalidate.push(...predicateKeys(c.predicate));
        if(!evaluatePredicate(c.predicate,w.facts)) {r.blocked=true;r.reasons.push("Shared constraint failed: "+c.id);}
      }
      for(const member of b.members){
        if(!(member.guards||[]).every(p=>evaluatePredicate(p,w.facts))){r.blocked=true;r.reasons.push("Linked source guard failed: "+member.id);}
      }
      if(r.regenerate)r.reasons.push("Computation or effect changed");
      if(r.reviewRequired)r.reasons.push("Missing, consumed, expired or changed review");
    } catch(e) {r.blocked=true;r.reviewRequired=true;r.reasons.push(e.message);}
    result.set(a.id,r);
  }
  // Least fixed point over computation edges. Shared review evidence was
  // projected over its connected cohort above. Graph
  // reachability itself is established prior art, not a new algorithm claim.
  let changed=true;
  while(changed) {
    changed=false;
    for(const a of w.actions) {
      const r=result.get(a.id);
      if((a.parents||[]).some(id=>result.get(id).blocked) && !r.blocked){r.blocked=true;r.reasons.push("Upstream evidence is blocked");changed=true;}
      if((a.parents||[]).some(id=>result.get(id).regenerate) && !r.regenerate){r.regenerate=true;r.reviewRequired=true;r.reasons.push("Upstream computation changed");changed=true;}
    }
  }
  return w.actions.map(a=>{
    const r=result.get(a.id);r.revalidate=unique(r.revalidate);r.reasons=unique(r.reasons);
    r.state=a.approval?.consumed?"consumed":r.blocked?"blocked":r.regenerate?"regenerate":r.reviewRequired?"review_required":"preserved";
    return r;
  });
}
export function approveWorkflow(input, ids, {reviewer,now=Date.now(),lifetimeMs=3600000}={}) {
  if(!reviewer || !Number.isFinite(lifetimeMs) || lifetimeMs<=0)throw Error("A reviewer and positive lifetime are required");
  const w=structuredClone(input), index=validateWorkflow(w), plan=reviewRenewal(w,{now});
  for(const id of unique(ids)) {
    const a=index.get(id);if(!a)throw Error("Unknown action");
    const decision=plan.find(r=>r.id===id);
    if(decision.blocked||decision.regenerate||a.approval?.consumed)throw Error("Rebuild or resolve blocked evidence before review; consumed actions cannot be approved again");
    const b=bindings(w,a,index);
    a.approval={effect:b.effect,review:b.review,reviewer,approvedAt:now,expiresAt:now+lifetimeMs,consumed:false};
  }
  return w;
}
export function rebuildAction(input,id,effect) {
  const w=structuredClone(input),index=validateWorkflow(w),a=index.get(id);if(!a)throw Error("Unknown action");
  a.effect=structuredClone(effect);const b=bindings(w,a,index);a.prepared={effect:b.effect,compute:b.compute};a.approval=null;return w;
}
export function consumeAction(input,id,options={}) {
  const w=structuredClone(input),a=w.actions.find(a=>a.id===id);if(!a)throw Error("Unknown action");
  if(reviewRenewal(w,options).find(r=>r.id===id).state!=="preserved")throw Error("Execution denied: review is not current");
  // The durable adapter must perform this comparison and effect atomically.
  a.approval.consumed=true;return w;
}
