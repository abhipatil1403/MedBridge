import { init, killThreads } from 'z3-solver';
import { performance } from 'node:perf_hooks';
import { digest } from './review-renewal.mjs';
import { parseResidual, eligible, grantCurrent, resourceAmount } from './residual-model.mjs';

let apiPromise=null,queue=Promise.resolve(),contextNumber=0;
const backends=new Set();
const serial=operation=>{const result=queue.then(operation);queue=result.catch(()=>{});return result;};
const structure=w=>({actions:w.actions.map(a=>({id:a.id,requires:a.requires,anyOf:a.anyOf,goals:a.goals,uses:Object.keys(a.uses).sort()})),
  resources:w.resources.map(r=>r.id),goals:w.goals.map(g=>g.id),reviews:w.reviews.map(r=>({id:r.id,actions:r.actions})),mutex:w.mutex});

// Generic monolithic Optimize encoding. It deliberately does not use the
// component solver, branch bounds, previous incumbent, or decision cache.
class Program {
  constructor(api,ctx,w,timeoutMs) {
    this.api=api;this.ctx=ctx;this.s=new ctx.Optimize();this.s.set('timeout',timeoutMs);this.s.set('priority','lex');
    this.params=new Map();
    const name=(...parts)=>JSON.stringify(parts);
    this.param=(key,boolean=false)=>{
      if(!this.params.has(key))this.params.set(key,boolean?ctx.Bool.const(key):ctx.Int.const(key));
      return this.params.get(key);
    };
    const p=(kind,id,boolean=false)=>this.param(name(kind,id),boolean);
    const or=xs=>xs.length?ctx.Or(...xs):ctx.Bool.val(false);
    const sum=xs=>xs.length?ctx.Sum(...xs):ctx.Int.val(0);
    this.x=new Map(w.actions.map(a=>[a.id,ctx.Bool.const(name('action',a.id))]));
    this.r=new Map(w.reviews.map(r=>[r.id,ctx.Bool.const(name('review',r.id))]));
    for(const a of w.actions) {
      const selected=this.x.get(a.id),coverage=or(w.reviews.filter(r=>r.actions.includes(a.id)).map(r=>this.r.get(r.id)));
      this.s.add(ctx.Implies(selected,ctx.And(p('eligible',a.id,true),ctx.Not(p('past',a.id,true)),
        ctx.Or(p('grant',a.id,true),ctx.And(p('reviewable',a.id,true),coverage)))));
      for(const parent of a.requires)this.s.add(ctx.Implies(selected,ctx.Or(this.x.get(parent),p('done',parent,true))));
      if(a.anyOf.length)this.s.add(ctx.Implies(selected,or(a.anyOf.map(id=>ctx.Or(this.x.get(id),p('done',id,true))))));
    }
    for(const r of w.resources)this.s.add(sum(w.actions.filter(a=>Object.hasOwn(a.uses,r.id)).map(a=>
      ctx.If(this.x.get(a.id),this.param(name('use',a.id,r.id)),0))).add(p('historical',r.id)).le(p('available',r.id)));
    for(const m of w.mutex)this.s.add(sum(m.actions.map(id=>ctx.Sum(ctx.If(this.x.get(id),1,0),ctx.If(p('past',id,true),1,0)))).le(1));
    this.progress=sum(w.goals.map(g=>ctx.If(ctx.And(ctx.Not(p('oldgoal',g.id,true)),
      or(w.actions.filter(a=>a.goals.includes(g.id)).map(a=>this.x.get(a.id)))),p('weight',g.id),0)));
    this.reviewCost=sum(w.reviews.map(r=>ctx.If(this.r.get(r.id),p('cost',r.id),0)));
    this.effort=sum(w.actions.map(a=>ctx.If(this.x.get(a.id),p('effort',a.id),0)));
    this.s.maximize(this.progress);this.s.minimize(this.reviewCost);this.s.minimize(this.effort);
  }
  async solve(w,order) {
    const {ctx,api}=this,values=new Map(),name=(...parts)=>JSON.stringify(parts);
    const done=new Set(w.history.filter(h=>h.status==='confirmed').map(h=>h.actionId));
    const past=new Set(w.history.filter(h=>h.status!=='no_effect').map(h=>h.actionId));
    const oldGoals=new Set(w.history.filter(h=>h.status==='confirmed').flatMap(h=>h.goals));
    for(const a of w.actions) {
      for(const [kind,value] of [['eligible',eligible(w,a)],['past',past.has(a.id)],['done',done.has(a.id)],
        ['grant',grantCurrent(w,a)],['reviewable',a.reviewable],['effort',a.effort]])values.set(name(kind,a.id),value);
      for(const [r,n] of Object.entries(a.uses))values.set(name('use',a.id,r),n);
    }
    for(const r of w.resources) {
      values.set(name('historical',r.id),w.history.filter(h=>h.status!=='no_effect').reduce((n,h)=>n+resourceAmount(h.uses,r.id),0));
      values.set(name('available',r.id),r.limit-r.used);
    }
    for(const r of w.reviews)values.set(name('cost',r.id),r.cost);
    for(const g of w.goals){values.set(name('oldgoal',g.id),oldGoals.has(g.id));values.set(name('weight',g.id),g.weight);}
    this.s.push();
    try {
      this.s.add(...[...this.params].map(([key,symbol])=>symbol.eq(values.get(key))));
      const status=await this.s.check();
      if(status!=='sat')return {status:'hold',optimal:false,reason:'SMT '+status};
      // The pinned high-level binding returns no objective handles. Objective
      // indices are 0..2; use its low-level API to reject open timeout bounds.
      for(let i=0;i<3;i++) {
        const lower=api.Z3.optimize_get_lower(ctx.ptr,this.s.ptr,i);api.Z3.inc_ref(ctx.ptr,lower);
        const upper=api.Z3.optimize_get_upper(ctx.ptr,this.s.ptr,i);api.Z3.inc_ref(ctx.ptr,upper);
        try {if(api.Z3.ast_to_string(ctx.ptr,lower)!==api.Z3.ast_to_string(ctx.ptr,upper))
          return {status:'hold',optimal:false,reason:'SMT optimality bounds remain open'};
        } finally {api.Z3.dec_ref(ctx.ptr,lower);api.Z3.dec_ref(ctx.ptr,upper);}
      }
      const model=this.s.model();
      try {
        const number=expression=>{const value=Number(model.eval(expression).toString());
          if(!Number.isSafeInteger(value)||value<0)throw Error('SMT returned a non-finite objective');return value;};
        const selected=new Set([...this.x].filter(([,v])=>ctx.isTrue(model.eval(v,true))).map(([id])=>id));
        return {status:'planned',optimal:true,actions:order.filter(id=>selected.has(id)),
          reviews:[...this.r].filter(([,v])=>ctx.isTrue(model.eval(v,true))).map(([id])=>id).sort(),
          progress:number(this.progress),reviewCost:number(this.reviewCost),effort:number(this.effort)};
      } finally {model.release();}
    } finally {this.s.pop();}
  }
  close(){this.s.release();}
}

// A stronger same-language baseline: incremental Boolean/PB constraints with
// exact lexicographic binary search, rather than symbolic arithmetic Optimize.
// Resource/objective coefficients are current constants, not unconstrained Int
// parameters. Large objective totals use arithmetic to avoid PB int32 overflow.
class ProgramPB {
  constructor(api,ctx,w,timeoutMs) {
    this.ctx=ctx;this.timeoutMs=timeoutMs;this.s=new ctx.Solver();this.params=new Map();
    const name=(...parts)=>JSON.stringify(parts),or=xs=>xs.length?ctx.Or(...xs):ctx.Bool.val(false);
    this.p=(kind,id)=>{const key=name(kind,id);if(!this.params.has(key))this.params.set(key,ctx.Bool.const(key));return this.params.get(key);};
    this.x=new Map(w.actions.map(a=>[a.id,ctx.Bool.const(name('action',a.id))]));
    this.r=new Map(w.reviews.map(r=>[r.id,ctx.Bool.const(name('review',r.id))]));
    for(const a of w.actions) {
      this.s.add(ctx.Implies(this.x.get(a.id),ctx.And(this.p('eligible',a.id),ctx.Not(this.p('past',a.id)),
        ctx.Or(this.p('grant',a.id),ctx.And(this.p('reviewable',a.id),
          or(w.reviews.filter(r=>r.actions.includes(a.id)).map(r=>this.r.get(r.id))))))));
      for(const parent of a.requires)this.s.add(ctx.Implies(this.x.get(a.id),ctx.Or(this.x.get(parent),this.p('done',parent))));
      if(a.anyOf.length)this.s.add(ctx.Implies(this.x.get(a.id),or(a.anyOf.map(id=>ctx.Or(this.x.get(id),this.p('done',id))))));
    }
    this.goals=new Map(w.goals.map(g=>[g.id,or(w.actions.filter(a=>a.goals.includes(g.id)).map(a=>this.x.get(a.id)))]));
  }
  weighted(terms,bound,minimum=false) {
    const {ctx}=this,items=terms.filter(t=>t.weight>0),total=items.reduce((n,t)=>n+t.weight,0);
    if(minimum&&bound<=0||!minimum&&bound>=total)return ctx.Bool.val(true);
    if(minimum&&bound>total||!minimum&&bound<0)return ctx.Bool.val(false);
    if(total<=2_147_483_647)return minimum?ctx.PbGe(items.map(t=>t.variable),items.map(t=>t.weight),bound):
      ctx.PbLe(items.map(t=>t.variable),items.map(t=>t.weight),bound);
    const expression=items.length?ctx.Sum(...items.map(t=>ctx.If(t.variable,t.weight,0))):ctx.Int.val(0);
    return minimum?expression.ge(bound):expression.le(bound);
  }
  async solve(w,order) {
    const {ctx}=this,deadline=performance.now()+this.timeoutMs;
    const confirmed=w.history.filter(h=>h.status==='confirmed'),possible=w.history.filter(h=>h.status!=='no_effect');
    const done=new Set(confirmed.map(h=>h.actionId)),past=new Set(possible.map(h=>h.actionId)),old=new Set(confirmed.flatMap(h=>h.goals));
    const values=new Map(),name=(...parts)=>JSON.stringify(parts);
    for(const a of w.actions)for(const [kind,value] of [['eligible',eligible(w,a)],['past',past.has(a.id)],
      ['grant',grantCurrent(w,a)],['reviewable',a.reviewable],['done',done.has(a.id)]])values.set(name(kind,a.id),value);
    const check=async()=>{
      const remaining=Math.floor(deadline-performance.now());if(remaining<=0)return 'unknown';
      this.s.set('timeout',remaining);return this.s.check();
    };
    this.s.push();
    try {
      this.s.add(...[...this.params].map(([key,value])=>value.eq(values.get(key))));
      for(const r of w.resources)this.s.add(this.weighted(w.actions.map(a=>({variable:this.x.get(a.id),weight:resourceAmount(a.uses,r.id)})),
        r.limit-r.used-possible.reduce((n,h)=>n+resourceAmount(h.uses,r.id),0)));
      for(const m of w.mutex)this.s.add(this.weighted(m.actions.map(id=>({variable:this.x.get(id),weight:1})),
        1-m.actions.filter(id=>past.has(id)).length));
      if(await check()!=='sat')return {status:'hold',optimal:false,reason:'PB model infeasible or timed out'};
      const objectives=[{terms:w.goals.filter(g=>!old.has(g.id)).map(g=>({variable:this.goals.get(g.id),weight:g.weight})),maximize:true},
        {terms:w.reviews.map(r=>({variable:this.r.get(r.id),weight:r.cost})),maximize:false},
        {terms:w.actions.map(a=>({variable:this.x.get(a.id),weight:a.effort})),maximize:false}];
      const optimum=[];
      for(const {terms,maximize} of objectives) {
        let low=0,high=terms.reduce((n,t)=>n+t.weight,0);
        while(low<high) {
          const middle=maximize?Math.ceil((low+high)/2):Math.floor((low+high)/2);
          this.s.push();this.s.add(this.weighted(terms,middle,maximize));
          let status;try{status=await check();}finally{this.s.pop();}
          if(status==='unknown')return {status:'hold',optimal:false,reason:'PB optimization timed out'};
          if(maximize){if(status==='sat')low=middle;else high=middle-1;}
          else{if(status==='sat')high=middle;else low=middle+1;}
        }
        optimum.push(low);this.s.add(this.weighted(terms,low,maximize));
      }
      if(await check()!=='sat')return {status:'hold',optimal:false,reason:'PB final model unavailable'};
      const model=this.s.model();
      try {
        const selected=new Set([...this.x].filter(([,v])=>ctx.isTrue(model.eval(v,true))).map(([id])=>id));
        return {status:'planned',optimal:true,actions:order.filter(id=>selected.has(id)),
          reviews:[...this.r].filter(([,v])=>ctx.isTrue(model.eval(v,true))).map(([id])=>id).sort(),
          progress:optimum[0],reviewCost:optimum[1],effort:optimum[2]};
      } finally {model.release();}
    } finally {this.s.pop();}
  }
  close(){this.s.release();}
}

export class NodeResidualSMT {
  constructor({maxPrograms=8,timeoutMs=5000,encoding='pb'}={}) {
    if(!Number.isSafeInteger(maxPrograms)||maxPrograms<1||maxPrograms>32||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>15000)
      throw Error('Invalid SMT resource limits');
    if(!['pb','optimize'].includes(encoding))throw Error('Unknown SMT encoding');
    this.encoding=encoding;this.maxPrograms=maxPrograms;this.timeoutMs=timeoutMs;this.cache=new Map();backends.add(this);
  }
  plan(input,{fresh=false,reset=false}={}) {
    const started=performance.now();
    // Serialize the entire API use, not just check(): the pinned WASM module
    // must not receive synchronous AST operations during an async solve.
    return serial(async()=>{
      backends.add(this);
      const {w,order}=parseResidual(input);
      const initStart=performance.now();
      if(!apiPromise)apiPromise=init().catch(error=>{apiPromise=null;throw error;});
      const api=await apiPromise,initializationMs=performance.now()-initStart;
      if(!this.ctx)this.ctx=new api.Context('residual'+(++contextNumber));
      if(reset){for(const p of this.cache.values())p.close();this.cache.clear();}
      const key=digest(structure(w));let program=!fresh?this.cache.get(key):null;
      const reusedProgram=!!program;
      if(!program) {
        const Implementation=this.encoding==='pb'?ProgramPB:Program;
        program=new Implementation(api,this.ctx,w,this.timeoutMs);
        if(!fresh){this.cache.set(key,program);while(this.cache.size>this.maxPrograms){
          const oldest=this.cache.keys().next().value;this.cache.get(oldest).close();this.cache.delete(oldest);
        }}
      }
      try {return {...await program.solve(w,order),stats:{strategy:(this.encoding==='pb'?'node_pb_':'node_z3_')+(fresh?'full':'incremental'),
        initializationMs,reusedProgram,latencyMs:performance.now()-started}};}
      finally {if(fresh)program.close();}
    });
  }
  close(){return serial(()=>{for(const p of this.cache.values())p.close();this.cache.clear();this.ctx=null;backends.delete(this);});}
}

// Research CLI/test teardown. This binding defers finalizer cleanup safely
// during long-running WASM calls and supplies explicit worker termination.
export function shutdownResidualSMT() {
  return serial(async()=>{
    for(const b of backends){for(const p of b.cache.values())p.close();b.cache.clear();b.ctx=null;}
    backends.clear();
    if(apiPromise){const api=await apiPromise;await killThreads(api.em);apiPromise=null;}
  });
}
