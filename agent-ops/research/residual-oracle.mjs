// Independent finite oracle: no planner, component builder, production checker
// or eligibility/grant helper is imported. Hashing is the shared wire format.
import { digest } from '../src/review-renewal.mjs';

function validGrant(w,a) {
  const keys=[...new Set([...a.evidenceKeys,...a.guards.map(g=>g.key)])].sort();
  const binding=digest({version:w.version,workflowId:w.id,epoch:w.authority.epoch,action:{id:a.id,effect:a.effect,
    evidenceKeys:a.evidenceKeys,guards:a.guards,requires:a.requires,anyOf:a.anyOf,uses:a.uses,goals:a.goals},
    evidence:Object.fromEntries(keys.map(k=>[k,Object.hasOwn(w.facts,k)?{value:w.facts[k]}:{missing:true}])),
    limits:w.resources.filter(r=>Object.hasOwn(a.uses,r.id)).map(r=>({id:r.id,limit:r.limit})),
    mutex:w.mutex.filter(m=>m.actions.includes(a.id))});
  return !!(w.authority.active&&a.grant&&!a.grant.consumed&&a.grant.reviewer&&a.grant.epoch===w.authority.epoch&&
    a.grant.expiresAt>w.now&&a.grant.binding===binding);
}

export function oracleAssess(w,selected,reviewIds) {
  if(new Set(selected).size!==selected.length||selected.some(id=>!w.actions.some(a=>a.id===id)))return {safe:false};
  const covered=new Set(w.reviews.filter(r=>reviewIds.includes(r.id)).flatMap(r=>r.actions));
  const requested=new Set(reviewIds);
  if(requested.size!==reviewIds.length||reviewIds.some(id=>!w.reviews.some(r=>r.id===id)))return {safe:false};
  for(const id of selected) {
    const a=w.actions.find(a=>a.id===id);
    if(!w.authority.active||!a.enabled||a.evidenceKeys.some(k=>!Object.hasOwn(w.facts,k))||
      a.guards.some(g=>!Object.hasOwn(w.facts,g.key)||digest(w.facts[g.key])!==digest(g.value))||
      w.history.some(h=>h.actionId===id&&h.status!=='no_effect')||
      !validGrant(w,a)&&(!a.reviewable||!covered.has(id)))return {safe:false};
  }
  const unknown=w.history.filter(h=>h.status==='unknown'), old=new Set(w.history.filter(h=>h.status==='confirmed').flatMap(h=>h.goals));
  let progress=Infinity;
  for(let mask=0;mask<2**unknown.length;mask++) {
    const events=w.history.filter(h=>h.status==='confirmed').concat(unknown.filter((_,i)=>mask&2**i));
    const done=new Set(events.map(h=>h.actionId)), goals=new Set(events.flatMap(h=>h.goals));
    const counts=Object.fromEntries(w.resources.map(r=>[r.id,r.used]));
    for(const h of events)for(const [k,n] of Object.entries(h.uses))counts[k]+=n;
    for(const id of selected) {
      const a=w.actions.find(a=>a.id===id);
      if(done.has(id)||!a.requires.every(p=>done.has(p))||a.anyOf.length&&!a.anyOf.some(p=>done.has(p)))return {safe:false};
      done.add(id);a.goals.forEach(g=>goals.add(g));
      for(const [k,n] of Object.entries(a.uses))counts[k]+=n;
    }
    if(w.resources.some(r=>counts[r.id]>r.limit)||w.mutex.some(m=>m.actions.reduce((n,id)=>n+Number(done.has(id)),0)>1))return {safe:false};
    progress=Math.min(progress,w.goals.reduce((n,g)=>n+Number(goals.has(g.id)&&!old.has(g.id))*g.weight,0));
  }
  return {safe:true,progress,reviewCost:w.reviews.filter(r=>requested.has(r.id)).reduce((n,r)=>n+r.cost,0),
    effort:w.actions.filter(a=>selected.includes(a.id)).reduce((n,a)=>n+a.effort,0)};
}

export function oracleOrder(w) {
  const result=[],left=new Set(w.actions.map(a=>a.id));
  // Independent Kahn order (not the production DFS). Any topological order is
  // semantically equivalent in this monotone, finite action model.
  while(left.size) {
    const ready=w.actions.filter(a=>left.has(a.id)&&[...a.requires,...a.anyOf].every(id=>!left.has(id)))
      .map(a=>a.id).sort();
    if(!ready.length)throw Error('Oracle cycle');
    for(const id of ready){result.push(id);left.delete(id);}
  }
  return result;
}

export function exhaustiveResidualOracle(w) {
  if(w.actions.length>12||w.reviews.length>10)throw Error('Oracle limited to small independent verification cases');
  const ordered=oracleOrder(w);
  const current=new Set(w.actions.filter(a=>validGrant(w,a)).map(a=>a.id));
  const choices=Array.from({length:2**w.reviews.length},(_,rm)=>{
    const packages=w.reviews.filter((_,i)=>rm&2**i);
    return {ids:packages.map(r=>r.id),covered:new Set(packages.flatMap(r=>r.actions)),cost:packages.reduce((n,r)=>n+r.cost,0)};
  }).sort((a,b)=>a.cost-b.cost);
  let best=null;
  for(let mask=0;mask<2**ordered.length;mask++) {
    const selected=ordered.filter((_,i)=>mask&2**i);
    const needed=selected.filter(id=>!current.has(id));
    const cheapest=choices.find(c=>needed.every(id=>c.covered.has(id)));
    if(cheapest) {
      const reviews=cheapest.ids,result=oracleAssess(w,selected,reviews);if(!result.safe)continue;
      if(!best||result.progress>best.progress||result.progress===best.progress&&
        (result.reviewCost<best.reviewCost||result.reviewCost===best.reviewCost&&result.effort<best.effort))
        best={...result,actions:selected,reviews};
    }
  }
  return best;
}
