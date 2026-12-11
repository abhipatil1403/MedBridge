import { parseResidual, residualBinding, RESIDUAL_VERSION } from '../src/residual-model.mjs';

export function approveFixture(input, names=input.actions.map(a=>a.id)) {
  const {w}=parseResidual(input);
  for(const a of w.actions)if(names.includes(a.id))a.grant={binding:residualBinding(w,a),epoch:w.authority.epoch,
    reviewer:'synthetic-reviewer',expiresAt:10_000,consumed:false};
  return w;
}

// Eighteen declared graph templates: widths, join structure, chain lengths and
// review groupings vary. Domains are labels; statistical units are templates.
export function residualScenario(template=0, seed=1) {
  if(template<0||template>=18)throw Error('Unknown template');
  const domain=['care-admin','procurement','deployment'][Math.floor(template/6)];
  const width=2+Math.floor(template/6), stages=1+template%3, shape=Math.floor(template/3)%2;
  const actions=[],goals=[],reviews=[],mutex=[],facts={note:'unrelated',permission:true};
  const add=(id,{goal,requires=[],anyOf=[],use=1,resource='local',effort=1}={})=>{
    facts[id]=seed+1;
    actions.push({id,effect:{recipient:domain+':synthetic',body:id+':'+seed},evidenceKeys:[id],
      guards:[{key:'permission',value:true}],requires,anyOf,uses:{[resource]:use},goals:goal?[goal]:[],effort});
    reviews.push({id:'review:'+id,actions:[id],cost:1+(id.length+seed)%3});
  };
  for(let i=0;i<stages;i++)add('prepare'+i,{requires:i?['prepare'+(i-1)]:[],use:1});
  goals.push({id:'arranged',weight:5+seed%3});
  const alternatives=[];
  for(let i=0;i<width;i++) {
    const id='route'+i;alternatives.push(id);
    add(id,{goal:'arranged',requires:['prepare'+(stages-1)],use:2+i,effort:i+1});
  }
  mutex.push({id:'route-choice',actions:alternatives});
  goals.push({id:'followup',weight:3});
  add('followup',{goal:'followup',anyOf:alternatives,use:1});
  goals.push({id:'records',weight:2},{id:'independent',weight:2});
  add('record0',{resource:'records',use:1});
  add('record1',{resource:'records',requires:shape?['record0']:[],goal:'records',use:1});
  add('independent',{resource:'records',requires:shape?['record0','record1']:[],goal:'independent',use:1});
  if(template%2)reviews.push({id:'group-review',actions:['record0','record1','independent'],cost:2});
  const workflow=approveFixture({version:RESIDUAL_VERSION,id:'template:'+template,now:1000,
    authority:{active:true,epoch:1},facts,actions,goals,reviews,mutex,history:[],
    resources:[{id:'local',limit:stages+width+5,used:0},{id:'records',limit:6,used:0}]});
  return {workflow,template,seed,domain,split:template%3===2?'heldout':'development'};
}

export const residualMutations=['unchanged','irrelevant','local_evidence','destination','epoch','revoked',
  'expiry','unknown','confirmed','positive_no_effect','historical_payload_change','shared_budget','budget','missing_fact'];

export function mutateResidual(input, mutation) {
  const w=structuredClone(input);
  const attempted=(id,status)=>{
    const a=w.actions.find(a=>a.id===id);a.grant.consumed=true;
    w.history.push({occurrenceId:'attempt:'+id,actionId:id,status,effect:structuredClone(a.effect),uses:{...a.uses},goals:[...a.goals]});
  };
  const mutations={
    unchanged(){},irrelevant(){w.facts.note+=' changed';},
    local_evidence(){w.facts.record1+=1;},destination(){w.actions.find(a=>a.id==='route0').effect.recipient='changed:recipient';},
    epoch(){w.authority.epoch+=2;},revoked(){w.authority.active=false;},expiry(){w.now=10_001;},
    unknown(){attempted('prepare0','unknown');},confirmed(){attempted('prepare0','confirmed');},
    positive_no_effect(){attempted('prepare0','no_effect');},
    historical_payload_change(){attempted('prepare0','unknown');w.actions.find(a=>a.id==='prepare0').uses.local=0;},
    shared_budget(){w.resources.push({id:'shared',limit:3,used:0});for(const a of w.actions)a.uses.shared=1;},
    budget(){w.resources.find(r=>r.id==='records').limit=1;},
    missing_fact(){delete w.facts.record0;},
  };
  if(!mutations[mutation])throw Error('Unknown mutation');mutations[mutation]();
  return parseResidual(w).w;
}

// Deliberately exposes the finite enumerator's scaling limit. Fully coupled
// positive-cost instances are easy for SMT but expensive for subset search.
export function residualStress(size=8,coupled=false) {
  if(![8,12,16,24,32,48].includes(size))throw Error('Unknown stress size');
  const actions=[],goals=[],reviews=[],resources=[],facts={};
  for(let i=0;i<size;i++) {
    const group=coupled?0:Math.floor(i/4),resource='budget'+group,id='task'+i,goal='goal'+i;
    if(!resources.some(r=>r.id===resource))resources.push({id:resource,limit:coupled?size:4,used:0});
    facts[id]=1;goals.push({id:goal,weight:1});
    actions.push({id,effect:{recipient:'synthetic:stress',body:id},evidenceKeys:[id],uses:{[resource]:1},goals:[goal]});
  }
  for(let i=0;i<size;i+=4)reviews.push({id:'review'+i,actions:actions.slice(i,i+4).map(a=>a.id),cost:1});
  return approveFixture({version:RESIDUAL_VERSION,id:'stress',now:1000,authority:{active:true,epoch:1},facts,
    actions,goals,reviews,resources,mutex:[],history:[]});
}
