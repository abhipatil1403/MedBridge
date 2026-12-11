import { performance } from 'node:perf_hooks';
import { digest } from './review-renewal.mjs';
import { parseResidual, residualComponents, eligible, grantCurrent, resourceAmount, RESIDUAL_VERSION } from './residual-model.mjs';
import { ResidualPlanner, certifyResidualSolution } from './residual-planner.mjs';
import { NodeResidualMILP } from './residual-milp.mjs';

export function hybridRoute(w) {
  for(const c of residualComponents(w)) {
    const candidates=c.actions.filter(a=>eligible(c,a)&&(grantCurrent(c,a)||a.reviewable)&&
      !c.history.some(h=>h.actionId===a.id&&h.status!=='no_effect'));
    const binding=c.resources.filter(r=>{
      const held=c.history.filter(h=>h.status!=='no_effect').reduce((n,h)=>n+resourceAmount(h.uses,r.id),0);
      return candidates.reduce((n,a)=>n+resourceAmount(a.uses,r.id),0)>r.limit-r.used-held;
    });
    if(candidates.length>8&&binding.length>1)return 'multiple_binding_resources';
  }
  return 'native';
}

// Async service facade. The synchronous ResidualPlanner stays usable without
// initializing WASM. Live review/dispatch authorization is never changed.
export class HybridResidualPlanner {
  constructor({maxWork=250_000,maxCacheEntries=128,solverTimeoutMs=5000,forceSolver=false}={}) {
    this.native=new ResidualPlanner({strategy:'hybrid_incremental',maxWork,maxCacheEntries});
    this.solver=new NodeResidualMILP({timeoutMs:solverTimeoutMs});this.forceSolver=forceSolver;
  }
  async plan(input) {
    const started=performance.now(),{w}=parseResidual(input);
    let reason=this.forceSolver?'forced_solver':hybridRoute(w),native=null;
    if(reason==='native') {
      native=this.native.plan(w);
      if(native.status==='planned'||native.reason?.startsWith('Historical')) {
        native.stats={...native.stats,strategy:'hybrid_adaptive',route:'native',latencyMs:performance.now()-started};return native;
      }
      reason='native_search_limit';
    }
    try {
      const solution=await this.solver.plan(w);
      const stats={...solution.stats,backendStrategy:solution.stats.strategy,strategy:'hybrid_adaptive',route:reason,
        nativeLatencyMs:native?.stats.latencyMs||0,latencyMs:performance.now()-started};
      if(solution.status==='planned') {
        const plan=certifyResidualSolution(w,solution,stats);plan.stats.latencyMs=performance.now()-started;return plan;
      }
      return {version:RESIDUAL_VERSION,snapshot:digest(w),status:'hold',actions:[],reviews:[],disclosures:[],
        optimal:false,advisory:true,reason:solution.reason,stats};
    } catch(error) {
      // Backend initialization/failure cannot turn into an authorization bypass.
      return {version:RESIDUAL_VERSION,snapshot:digest(w),status:'hold',actions:[],reviews:[],disclosures:[],
        optimal:false,advisory:true,reason:'Solver unavailable: '+error.message,
        stats:{strategy:'hybrid_adaptive',route:reason,latencyMs:performance.now()-started}};
    }
  }
  close(){this.solver.cache.clear();}
}
