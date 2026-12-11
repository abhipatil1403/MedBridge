import { approveFixture, residualStress } from './residual-scenarios.mjs';
import { parseResidual } from '../src/residual-model.mjs';

export function residualRandom(seed=1,size=9) {
  let state=seed>>>0;
  const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n;};
  const facts={},goals=Array.from({length:5},(_,i)=>({id:'g'+i,weight:random(14)})),actions=[];
  for(let i=0;i<size;i++) {
    const id='a'+i;facts[id]=1;
    const earlier=actions.map(a=>a.id),requires=earlier.length&&random(4)===0?[earlier[random(earlier.length)]]:[];
    const anyOf=earlier.length>1&&random(5)===0?earlier.slice(-2):[];
    actions.push({id,effect:{to:'synthetic',body:id},evidenceKeys:[id],requires,anyOf,
      uses:{r0:random(5),r1:random(4)},goals:goals.filter(()=>random(3)===0).map(g=>g.id),effort:random(6)});
  }
  const reviews=[0,1,2].map(i=>({id:'review'+i,actions:actions.filter((_,j)=>j%3===i).map(a=>a.id),cost:random(5)}));
  reviews.push({id:'overlap',actions:actions.filter((_,i)=>i%2===0).map(a=>a.id),cost:random(5)});
  const mutex=seed%3===0?[{id:'choice',actions:['a1','a2']}]:[];
  const w=approveFixture({version:'residual-approval/1',id:'random:'+seed,now:1000,authority:{active:true,epoch:1},facts,
    actions,goals,reviews,mutex,history:[],resources:[{id:'r0',limit:5+random(12)},{id:'r1',limit:4+random(10)}]});
  // Diverse, specified changes; no labels pretend to be independent domains.
  for(let i=0;i<size;i++)if(random(3)===0)w.facts['a'+i]=2;
  if(seed%7===0)w.actions[3].reviewable=false;
  if(seed%11===0) {
    const a=w.actions[0];a.grant.consumed=true;
    w.history.push({occurrenceId:'unknown',actionId:a.id,status:'unknown',effect:a.effect,uses:{...a.uses},goals:[...a.goals]});
  }
  return parseResidual(w).w;
}

export function denseResidual(size=24,kind='scarce',seed=1) {
  const w=residualStress(size,true);
  if(!['scarce','weighted','overlap','uncertain','joins','multiple_resources'].includes(kind))throw Error('Unknown dense family');
  w.id='dense:'+kind+':'+size+':'+seed;
  w.resources[0].limit=Math.floor(size/2)+seed%3;
  for(let i=0;i<size;i++) {
    const a=w.actions[i];
    if(['weighted','multiple_resources'].includes(kind)) {
      a.uses.budget0=1+(i*7+seed)%5;w.goals[i].weight=1+(i*11+seed)%17;a.effort=(i+seed)%5;
    }
    if(kind==='overlap')a.goals=[w.goals[Math.floor(i/2)].id];
    if(kind==='joins'&&i%4===3)a.requires=[w.actions[i-1].id,w.actions[i-2].id];
    if(kind==='multiple_resources')a.uses.second=(i*3+seed)%4;
  }
  if(kind==='multiple_resources')w.resources.push({id:'second',limit:Math.floor(size*.6),used:0});
  if(kind==='overlap') {
    w.reviews=[0,1,2,3].map(i=>({id:'review'+i,actions:w.actions.filter((_,j)=>j%4===i).map(a=>a.id),cost:i+1}));
    w.reviews.push({id:'bundle',actions:w.actions.map(a=>a.id),cost:3});
  }
  let normalized=approveFixture(w);
  if(kind==='uncertain')for(const i of [0,1]) {
    const a=normalized.actions[i];a.grant.consumed=true;
    normalized.history.push({occurrenceId:'u'+i,actionId:a.id,status:'unknown',effect:a.effect,uses:{...a.uses},goals:[...a.goals]});
  }
  return normalized;
}
