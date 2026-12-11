import { eligible, grantCurrent, evaluateContinuation, resourceAmount } from './residual-model.mjs';

const ceilDiv=(a,b)=>(a+b-1n)/b;
// Exact ratio ordering and outward integer rounding avoid floating-point
// underestimates in bounds used to prove an optimum.
const ratio=(a,b)=>{
  const difference=BigInt(a.profit)*BigInt(b.cost)-BigInt(b.profit)*BigInt(a.cost);
  return difference>0n?-1:difference<0n?1:a.id.localeCompare(b.id);
};

/** Exact bounded branch-and-bound for the declared monotone residual model.
 * This is an alternative solver, not a new general branch-and-bound algorithm.
 * Uses possible effects for capacity/exclusivity, confirmed effects for
 * prerequisites, and exact set-cover costs for proposed human reviews.
 */
export function solveCompact(w, order, budget, minimumCover, warmStart=[]) {
  const confirmed=new Set(w.history.filter(h=>h.status==='confirmed').map(h=>h.actionId));
  const possible=new Set(w.history.filter(h=>h.status!=='no_effect').map(h=>h.actionId));
  const oldGoals=new Set(w.history.filter(h=>h.status==='confirmed').flatMap(h=>h.goals));
  const usage=w.resources.map(r=>r.used+w.history.filter(h=>h.status!=='no_effect').reduce((n,h)=>n+resourceAmount(h.uses,r.id),0));
  const limits=w.resources.map(r=>r.limit);
  const weights=w.goals.map(g=>oldGoals.has(g.id)?0:g.weight);
  const goalIndex=new Map(w.goals.map((g,i)=>[g.id,i]));
  const weight=mask=>{
    let result=0;
    for(let i=0;i<weights.length;i++)if(mask&(1n<<BigInt(i)))result+=weights[i];
    return result;
  };
  const groupCounts=w.mutex.map(m=>m.actions.filter(id=>possible.has(id)).length);
  const available=new Map(w.actions.map(a=>[a.id,eligible(w,a)&&!possible.has(a.id)&&(grantCurrent(w,a)||a.reviewable)]));
  const candidates=order.map(id=>w.actions.find(a=>a.id===id)).filter(a=>available.get(a.id)).map(a=>({
    ...a,needsReview:!grantCurrent(w,a),
    amounts:w.resources.map(r=>resourceAmount(a.uses,r.id)),
    goalMask:a.goals.reduce((mask,id)=>mask|(1n<<BigInt(goalIndex.get(id))),0n),
    groups:w.mutex.flatMap((m,i)=>m.actions.includes(a.id)?[i]:[]),
  }));
  const unknown=w.history.filter(h=>h.status==='unknown').map(h=>h.occurrenceId);
  const scored=ids=>{
    const selected=order.filter(id=>ids.includes(id));
    if(selected.length!==ids.length||selected.some(id=>!available.get(id)))return null;
    const absent=evaluateContinuation(w,selected,[]),present=evaluateContinuation(w,selected,unknown);
    if(!absent.safe||!present.safe)return null;
    const required=selected.filter(id=>!grantCurrent(w,w.actions.find(a=>a.id===id)));
    const reviews=minimumCover(required);if(!reviews)return null;
    return {actions:selected,...reviews,progress:absent.progress,
      effort:selected.reduce((n,id)=>n+w.actions.find(a=>a.id===id).effort,0)};
  };
  let best=scored([]),warmAccepted=false,nodes=0,pruned=0;
  if(!best)return null;
  const better=a=>a&&(a.progress>best.progress||a.progress===best.progress&&
    (a.reviewCost<best.reviewCost||a.reviewCost===best.reviewCost&&a.effort<best.effort));
  const warm=scored(warmStart);
  if(warm){warmAccepted=warmStart.length>0;if(better(warm))best=warm;}
  const suffix=Array(candidates.length+1).fill(0n);
  for(let i=candidates.length-1;i>=0;i--)suffix[i]=suffix[i+1]|candidates[i].goalMask;
  const chosen=new Set(),required=[];
  const fits=a=>a.requires.every(id=>confirmed.has(id)||chosen.has(id))&&
    (!a.anyOf.length||a.anyOf.some(id=>confirmed.has(id)||chosen.has(id)))&&
    a.groups.every(g=>groupCounts[g]===0)&&a.amounts.every((n,i)=>usage[i]+n<=limits[i]);
  const change=(a,direction)=>{
    for(let i=0;i<usage.length;i++)usage[i]+=direction*a.amounts[i];
    for(const g of a.groups)groupCounts[g]+=direction;
    if(direction===1){chosen.add(a.id);if(a.needsReview)required.push(a.id);}
    else{chosen.delete(a.id);if(a.needsReview)required.pop();}
  };
  // A feasible greedy seed improves pruning; it makes no optimality claim.
  const greedy=[...candidates].sort((a,b)=>{
    const cost=a=>Math.max(1,a.amounts.reduce((n,x)=>n+x,0));
    return ratio({id:a.id,profit:weight(a.goalMask),cost:cost(a)},
      {id:b.id,profit:weight(b.goalMask),cost:cost(b)});
  });
  let advanced=true;
  while(advanced){advanced=false;for(const a of greedy){budget.tick();if(!chosen.has(a.id)&&fits(a)){
    change(a,1);advanced=true;
  }}}
  const seed=scored([...chosen]);if(better(seed))best=seed;
  chosen.clear();required.length=0;
  for(let i=0;i<usage.length;i++)usage[i]=w.resources[i].used+w.history.filter(h=>h.status!=='no_effect').reduce((n,h)=>n+resourceAmount(h.uses,w.resources[i].id),0);
  for(let i=0;i<groupCounts.length;i++)groupCounts[i]=w.mutex[i].actions.filter(id=>possible.has(id)).length;

  function bounds(position,mask,progress) {
    let upper=weight(mask|suffix[position]);
    const remaining=candidates.slice(position).map(a=>({a,profit:weight(a.goalMask&~mask)})).filter(x=>x.profit>0);
    // Relax each resource separately to fractional knapsack, ignoring other
    // resources, dependencies and duplicate goal credit. This is optimistic.
    for(let r=0;r<limits.length;r++) {
      let capacity=limits[r]-usage[r],total=BigInt(progress);
      const items=[];
      for(const {a,profit} of remaining){budget.tick();if(a.amounts[r]===0)total+=BigInt(profit);
        else items.push({id:a.id,profit,cost:a.amounts[r]});}
      items.sort(ratio);
      for(const item of items) {
        if(capacity>=item.cost){capacity-=item.cost;total+=BigInt(item.profit);}
        else{total+=ceilDiv(BigInt(capacity)*BigInt(item.profit),BigInt(item.cost));break;}
      }
      upper=Math.min(upper,Number(total));
    }
    // Fractional minimum effort to attain the incumbent progress. Duplicate
    // goals are optimistically credited multiple times, keeping this a lower
    // bound. All actual efforts are integral, so upward rounding is sound.
    let need=Math.max(0,best.progress-progress),effortLower=0n;
    const efforts=[];
    for(const {a,profit} of remaining){budget.tick();if(a.effort===0)need=Math.max(0,need-profit);
      else efforts.push({id:a.id,profit,cost:a.effort});}
    efforts.sort(ratio);
    for(const item of efforts) {
      if(!need)break;
      if(need>=item.profit){need-=item.profit;effortLower+=BigInt(item.cost);}
      else{effortLower+=ceilDiv(BigInt(need)*BigInt(item.cost),BigInt(item.profit));need=0;}
    }
    return {upper,effortLower:Number(effortLower)};
  }
  function search(position,mask,effort) {
    budget.tick();nodes++;
    const coverage=minimumCover(required);if(!coverage){pruned++;return;}
    const progress=weight(mask);
    const current={actions:order.filter(id=>chosen.has(id)),...coverage,progress,effort};
    if(better(current))best=current;
    if(position===candidates.length)return;
    const bound=bounds(position,mask,progress);
    if(bound.upper<best.progress||bound.upper===best.progress&&
      (coverage.reviewCost>best.reviewCost||coverage.reviewCost===best.reviewCost&&effort+bound.effortLower>=best.effort)){
      pruned++;return;
    }
    const a=candidates[position];
    if(fits(a)){change(a,1);search(position+1,mask|a.goalMask,effort+a.effort);change(a,-1);}
    search(position+1,mask,effort);
  }
  search(0,0n,0);
  return {...best,iterations:1,engine:'compact_branch_bound',nodes,pruned,warmAccepted};
}
