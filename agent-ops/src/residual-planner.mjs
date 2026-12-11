import { performance } from 'node:perf_hooks';
import { digest } from './review-renewal.mjs';
import { solveCompact } from './residual-compact.mjs';
import { parseResidual, residualComponents, worlds, grantCurrent, eligible,
  evaluateContinuation, residualBinding, RESIDUAL_VERSION } from './residual-model.mjs';

const compare = (a,b) => b.progress-a.progress || a.reviewCost-b.reviewCost || a.effort-b.effort ||
  JSON.stringify([a.actions,a.reviews]).localeCompare(JSON.stringify([b.actions,b.reviews]));
const exhausted = () => Object.assign(Error('Bounded planner work limit reached'),{code:'PLANNER_LIMIT'});
function meter(limit) {
  let work=0;
  return {tick(){if(++work>limit)throw exhausted();}, get work(){return work;}};
}

function compile(w, order) {
  const candidates = order.filter(id => {
    const a=w.actions.find(a=>a.id===id);
    return eligible(w,a) && (grantCurrent(w,a)||a.reviewable) &&
      !w.history.some(h=>h.actionId===id && h.status!=='no_effect');
  });
  if(candidates.length>16)throw exhausted();
  const needs = new Set(candidates.filter(id=>!grantCurrent(w,w.actions.find(a=>a.id===id))));
  return {candidates,needs,coverCache:new Map()};
}

function cover(w, required, cache, budget) {
  const key=required.join('|');
  if(cache.has(key))return cache.get(key);
  budget.tick();
  if(!required.length){const empty={reviews:[],reviewCost:0};cache.set(key,empty);return empty;}
  let best=null;
  // Exact weighted set-cover recurrence. Each chosen package removes at least
  // the first uncovered action, so even zero-cost packages terminate.
  for(const pkg of w.reviews.filter(r=>r.actions.includes(required[0]))) {
    budget.tick();
    const rest=cover(w,required.filter(id=>!pkg.actions.includes(id)),cache,budget);
    if(!rest)continue;
    const entry={reviews:[...rest.reviews,pkg.id].sort(),reviewCost:rest.reviewCost+pkg.cost};
    if(!best || entry.reviewCost<best.reviewCost || entry.reviewCost===best.reviewCost &&
      JSON.stringify(entry.reviews)<JSON.stringify(best.reviews))best=entry;
  }
  cache.set(key,best);return best;
}

function bestOnWorlds(w, compiled, known, budget, fixed=false) {
  let best=null;
  for(let mask=0;mask<2**compiled.candidates.length;mask++) {
    budget.tick();
    const selected=compiled.candidates.filter((_,i)=>mask&2**i);
    // Fixed-action adapter retains the declared preferred branch when possible.
    // It uses the SAME safety checker and uncertainty accounting as other arms.
    if(fixed && w.mutex.some(m => m.actions.some(id=>selected.includes(id)) &&
      !selected.includes(m.actions[0])))continue;
    let progress=Infinity, safe=true;
    for(const world of known) {
      budget.tick();const result=evaluateContinuation(w,selected,world);
      if(!result.safe){safe=false;break;}progress=Math.min(progress,result.progress);
    }
    if(!safe)continue;
    const required=selected.filter(id=>compiled.needs.has(id));
    const coverage=cover(w,required,compiled.coverCache,budget);if(!coverage)continue;
    const candidate={actions:selected,...coverage,progress,
      effort:selected.reduce((n,id)=>n+w.actions.find(a=>a.id===id).effort,0)};
    if(!best || compare(candidate,best)<0)best=candidate;
  }
  return best;
}

function solve(w, order, budget, mode) {
  const compiled=compile(w,order), all=worlds(w);
  if(mode==='full'||mode==='fixed')return {...bestOnWorlds(w,compiled,all,budget,mode==='fixed'),iterations:1,engine:'enumeration'};
  const known=[all[0]], seen=new Set([JSON.stringify(all[0])]);
  for(let iteration=1;iteration<=all.length;iteration++) {
    const candidate=bestOnWorlds(w,compiled,known,budget);
    if(!candidate)return null;
    let counterexample=null;
    for(const world of all) {
      budget.tick();const result=evaluateContinuation(w,candidate.actions,world);
      if(!result.safe || result.progress<candidate.progress){counterexample=world;break;}
    }
    if(!counterexample)return {...candidate,iterations:iteration,engine:'cegis_enumeration'};
    const key=JSON.stringify(counterexample);
    if(seen.has(key))throw Error('Counterexample refinement did not advance');
    seen.add(key);known.push(counterexample);
  }
  throw Error('Finite-world refinement failed');
}

function disclosure(w, actions, reviews) {
  return reviews.map(id=>({id,actions:actions.filter(name=>!grantCurrent(w,w.actions.find(a=>a.id===name)) &&
    w.reviews.find(r=>r.id===id).actions.includes(name)).map(name=>({id:name,
      binding:residualBinding(w,w.actions.find(a=>a.id===name))}))}));
}

export function certifyResidualSolution(input,solution,stats={}) {
  const {w,order}=parseResidual(input);
  if(solution.status!=='planned'||solution.optimal!==true)throw Error('Only a completed exact solve can be certified as optimal');
  if(new Set(solution.actions).size!==solution.actions.length||solution.actions.some(id=>!order.includes(id)))throw Error('Invalid solver action scope');
  if(!Array.isArray(solution.reviews)||new Set(solution.reviews).size!==solution.reviews.length||solution.reviews.some(id=>!w.reviews.some(r=>r.id===id)))throw Error('Invalid solver review scope');
  const plan={version:RESIDUAL_VERSION,snapshot:digest(w),status:'planned',advisory:true,
    actions:order.filter(id=>solution.actions.includes(id)),reviews:[...solution.reviews].sort(),
    progress:solution.progress,reviewCost:solution.reviewCost,effort:solution.effort,optimal:true,
    optimalityScope:'Finite declared model; prospective reviews assumed accepted; not minimum human time',stats};
  plan.disclosures=disclosure(w,plan.actions,plan.reviews);
  const checked=checkResidualPlan(w,plan);
  plan.pendingReviewActions=checked.pendingReviewActions;plan.requiresHumanReview=!checked.executable;
  return plan;
}

export function checkResidualPlan(input, plan, {allowPendingReviews=true}={}) {
  const {w,actions,order}=parseResidual(input);
  if(plan.version!==RESIDUAL_VERSION || plan.snapshot!==digest(w))throw Error('Stale or foreign residual certificate');
  if(!Array.isArray(plan.actions)||!Array.isArray(plan.reviews)||
    new Set(plan.actions).size!==plan.actions.length||new Set(plan.reviews).size!==plan.reviews.length)
    throw Error('Duplicate or missing certificate selections');
  if(plan.actions.some(id=>!actions.has(id))||plan.reviews.some(id=>!w.reviews.some(r=>r.id===id)))throw Error('Unknown certificate selection');
  if(JSON.stringify(plan.actions)!==JSON.stringify(order.filter(id=>plan.actions.includes(id))))throw Error('Actions must use canonical dependency order');
  const required=plan.actions.filter(id=>!grantCurrent(w,actions.get(id)));
  if(required.some(id=>!actions.get(id).reviewable || !plan.reviews.some(r=>w.reviews.find(x=>x.id===r).actions.includes(id))))
    throw Error('Missing permissible review coverage');
  if(!allowPendingReviews && required.length)throw Error('Fresh human approval is still required');
  let progress=Infinity;
  for(const world of worlds(w)) {
    const result=evaluateContinuation(w,plan.actions,world);
    if(!result.safe)throw Error('Unsafe continuation: '+result.reason);
    progress=Math.min(progress,result.progress);
  }
  const reviewCost=plan.reviews.reduce((n,id)=>n+w.reviews.find(r=>r.id===id).cost,0);
  const effort=plan.actions.reduce((n,id)=>n+actions.get(id).effort,0);
  if(plan.progress!==progress || plan.reviewCost!==reviewCost || plan.effort!==effort)throw Error('Certificate objective mismatch');
  if(digest(plan.disclosures)!==digest(disclosure(w,plan.actions,plan.reviews)))throw Error('Review disclosure mismatch');
  return {safe:true,progress,reviewCost,pendingReviewActions:required,
    // A verified conditional plan is not an execution authorization.
    executable:required.length===0};
}

export class ResidualPlanner {
  constructor({strategy='hybrid_incremental',maxWork=250_000,maxCacheEntries=128}={}) {
    if(!['hybrid_incremental','compact_global','component_incremental','global_incremental','full_exact','fixed_action'].includes(strategy))throw Error('Unknown residual strategy');
    if(!Number.isSafeInteger(maxWork)||maxWork<1||maxWork>5_000_000)throw Error('Invalid work bound');
    if(!Number.isSafeInteger(maxCacheEntries)||maxCacheEntries<0||maxCacheEntries>512)throw Error('Invalid cache bound');
    this.strategy=strategy;this.maxWork=maxWork;this.maxCacheEntries=maxCacheEntries;this.cache=new Map();this.incumbents=new Map();
  }
  plan(input) {
    const start=performance.now(),{w,order}=parseResidual(input),budget=meter(this.maxWork);
    let repaired=0,reused=0,iterations=0,searchNodes=0,prunedNodes=0,warmAccepted=0;
    const engines=[];
    const stats=()=>({strategy:this.strategy,work:budget.work,repairedComponents:repaired,reusedComponents:reused,
      iterations,searchNodes,prunedNodes,warmAccepted,engines,cacheEntries:this.cache.size,latencyMs:performance.now()-start});
    const hold=reason=>({version:RESIDUAL_VERSION,snapshot:digest(w),status:'hold',reason,
      actions:[],reviews:[],disclosures:[],optimal:false,stats:stats(),advisory:true});
    // No continuation can repair an already violated non-negative resource or
    // exclusivity invariant. HOLD is not a claim that past effects were safe.
    try {
      for(const world of worlds(w)) {
        budget.tick();if(!evaluateContinuation(w,[],world).safe)return hold('Historical state may already violate an invariant');
      }
      const components=['component_incremental','hybrid_incremental'].includes(this.strategy)?residualComponents(w):[w];
      const solutions=[];
      for(const c of components) {
        // Give the monolithic cache the SAME dependency projection and expiry
        // normalization; unused notes must not artificially disadvantage it.
        const keys=new Set(c.actions.flatMap(a=>[...a.evidenceKeys,...a.guards.map(g=>g.key)]));
        const projected={...c,now:0,facts:Object.fromEntries(Object.entries(c.facts).filter(([k])=>keys.has(k))),
          actions:c.actions.map(a=>({...a,grant:grantCurrent(c,a)?a.grant:null}))};
        const key=digest(projected), cached=this.strategy!=='full_exact'&&this.strategy!=='fixed_action'?this.cache.get(key):null;
        let solution=cached;
        if(solution){reused++;this.cache.delete(key);this.cache.set(key,solution);}
        else {
          repaired++;
          const componentOrder=order.filter(id=>c.actions.some(a=>a.id===id));
          const candidateCount=c.actions.filter(a=>eligible(c,a)&&(grantCurrent(c,a)||a.reviewable)&&
            !c.history.some(h=>h.actionId===a.id&&h.status!=='no_effect')).length;
          const compact=this.strategy==='compact_global'||this.strategy==='hybrid_incremental'&&candidateCount>8;
          const scopeKey=digest({workflowId:c.id,actions:c.actions.map(a=>a.id).sort()});
          if(compact) {
            const coverCache=new Map();
            solution=solveCompact(c,componentOrder,budget,
              required=>cover(c,[...required].sort(),coverCache,budget),this.incumbents.get(scopeKey)||[]);
          } else solution=solve(c,componentOrder,budget,
            this.strategy==='full_exact'?'full':this.strategy==='fixed_action'?'fixed':'cegis');
          if(!solution || !solution.actions)return hold('No safe continuation');
          iterations+=solution.iterations;
          searchNodes+=solution.nodes||0;prunedNodes+=solution.pruned||0;warmAccepted+=Number(!!solution.warmAccepted);
          if(this.strategy!=='full_exact'&&this.strategy!=='fixed_action'&&this.maxCacheEntries) {
            this.cache.set(key,structuredClone(solution));
            while(this.cache.size>this.maxCacheEntries)this.cache.delete(this.cache.keys().next().value);
            this.incumbents.delete(scopeKey);this.incumbents.set(scopeKey,[...solution.actions]);
            while(this.incumbents.size>this.maxCacheEntries)this.incumbents.delete(this.incumbents.keys().next().value);
          }
        }
        engines.push(solution.engine||'enumeration');
        solutions.push(solution);
      }
      const selected=new Set(solutions.flatMap(s=>s.actions));
      const plan={version:RESIDUAL_VERSION,snapshot:digest(w),status:'planned',advisory:true,
        actions:order.filter(id=>selected.has(id)),reviews:[...new Set(solutions.flatMap(s=>s.reviews))].sort(),
        progress:solutions.reduce((n,s)=>n+s.progress,0),reviewCost:solutions.reduce((n,s)=>n+s.reviewCost,0),
        effort:solutions.reduce((n,s)=>n+s.effort,0),optimal:this.strategy!=='fixed_action',
        optimalityScope:'Finite declared model; prospective reviews assumed accepted; not minimum human time',
      };
      plan.disclosures=disclosure(w,plan.actions,plan.reviews);
      const checked=checkResidualPlan(w,plan);
      plan.pendingReviewActions=checked.pendingReviewActions;
      // Fresh approval alone does not establish prerequisites for each dispatch.
      plan.requiresHumanReview=!checked.executable;
      plan.stats=stats();return plan;
    } catch(e) {
      if(e.code==='PLANNER_LIMIT')return hold(e.message);
      throw e;
    }
  }
}
