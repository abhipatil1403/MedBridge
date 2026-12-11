import loadHighs from 'highs';
import { performance } from 'node:perf_hooks';
import { digest } from './review-renewal.mjs';
import { parseResidual, eligible, grantCurrent, resourceAmount } from './residual-model.mjs';

let modulePromise=null;
// Monolithic compact robust MILP; no component decomposition or branch bounds.
// Node/WASM keeps deployment independent of a Python installation/service.
export class NodeResidualMILP {
  constructor({timeoutMs=5000,cacheResults=false,maxCacheEntries=32}={}) {
    if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>15000||!Number.isInteger(maxCacheEntries)||maxCacheEntries<0||maxCacheEntries>128)
      throw Error('Invalid MILP limits');
    this.timeoutMs=timeoutMs;this.cacheResults=cacheResults;this.maxCacheEntries=maxCacheEntries;this.cache=new Map();
  }
  async plan(input) {
    const start=performance.now(),{w,order}=parseResidual(input),keys=new Set(w.actions.flatMap(a=>[...a.evidenceKeys,...a.guards.map(g=>g.key)]));
    const key=digest({...w,now:0,facts:Object.fromEntries(Object.entries(w.facts).filter(([k])=>keys.has(k))),
      actions:w.actions.map(a=>({...a,grant:grantCurrent(w,a)?a.grant:null}))});
    const stats=(cacheHit=false)=>({strategy:this.cacheResults?'node_milp_cached':'node_milp_full',cacheHit,latencyMs:performance.now()-start});
    if(this.cacheResults&&this.cache.has(key))return {...structuredClone(this.cache.get(key)),stats:stats(true)};
    if(!modulePromise)modulePromise=loadHighs().catch(e=>{modulePromise=null;throw e;});
    const highs=await modulePromise,deadline=performance.now()+this.timeoutMs;
    const actionIndex=new Map(w.actions.map((a,i)=>[a.id,i]));
    const possible=w.history.filter(h=>h.status!=='no_effect'),confirmed=w.history.filter(h=>h.status==='confirmed');
    const past=new Set(possible.map(h=>h.actionId)),done=new Set(confirmed.map(h=>h.actionId)),old=new Set(confirmed.flatMap(h=>h.goals));
    const constraints=[];
    const expression=terms=>terms.filter(([,n])=>n!==0).map(([v,n])=>(n<0?'- ':'+ ')+Math.abs(n)+' '+v).join(' ').replace(/^\+ /,'')||'0 d';
    const add=(terms,operator,rhs)=>constraints.push('c'+constraints.length+': '+expression(terms)+' '+operator+' '+rhs);
    for(const [i,a] of w.actions.entries()) {
      if(!eligible(w,a)||past.has(a.id))add([['x'+i,1]],'<=',0);
      if(!grantCurrent(w,a)) {
        if(!a.reviewable)add([['x'+i,1]],'<=',0);
        else add([['x'+i,1],...w.reviews.flatMap((r,j)=>r.actions.includes(a.id)?[['r'+j,-1]]:[])],'<=',0);
      }
      for(const parent of a.requires)add([['x'+i,1],['x'+actionIndex.get(parent),-1]],'<=',Number(done.has(parent)));
      if(a.anyOf.length)add([['x'+i,1],...a.anyOf.map(id=>['x'+actionIndex.get(id),-1])],'<=',a.anyOf.filter(id=>done.has(id)).length);
    }
    for(const r of w.resources)add(w.actions.map((a,i)=>['x'+i,resourceAmount(a.uses,r.id)]),'<=',
      r.limit-r.used-possible.reduce((n,h)=>n+resourceAmount(h.uses,r.id),0));
    for(const m of w.mutex)add(m.actions.map(id=>['x'+actionIndex.get(id),1]),'<=',1-m.actions.filter(id=>past.has(id)).length);
    for(const [i,g] of w.goals.entries())add([['g'+i,1],...w.actions.flatMap((a,j)=>a.goals.includes(g.id)?[['x'+j,-1]]:[])],'<=',Number(old.has(g.id)));
    const objectives=[{direction:'Maximize',terms:w.goals.map((g,i)=>['g'+i,old.has(g.id)?0:g.weight])},
      {direction:'Minimize',terms:w.reviews.map((r,i)=>['r'+i,r.cost])},
      {direction:'Minimize',terms:w.actions.map((a,i)=>['x'+i,a.effort])}];
    const binaries=[...w.actions.map((_,i)=>'x'+i),...w.reviews.map((_,i)=>'r'+i),...w.goals.map((_,i)=>'g'+i)];
    const optimum=[];let result;
    for(const objective of objectives) {
      const seconds=(deadline-performance.now())/1000;
      if(seconds<=0)return {status:'hold',optimal:false,reason:'MILP deadline reached',stats:stats()};
      const lp=objective.direction+'\nobj: '+expression(objective.terms)+'\nSubject To\n'+constraints.join('\n')+
        '\nBounds\nd = 0\n'+(binaries.length?'Binaries\n'+binaries.join(' ')+'\n':'')+'End';
      result=highs.solve(lp,{output_flag:false,mip_rel_gap:0,mip_abs_gap:0,time_limit:seconds,threads:1});
      if(result.Status!=='Optimal')return {status:'hold',optimal:false,reason:'MILP '+result.Status,stats:stats()};
      const value=Math.round(result.ObjectiveValue);
      if(!Number.isSafeInteger(value)||value<0||Math.abs(value-result.ObjectiveValue)>1e-5)throw Error('MILP objective is not an integer');
      optimum.push(value);add(objective.terms,'=',value);
    }
    const chosen=new Set(w.actions.filter((_,i)=>(result.Columns['x'+i]?.Primal||0)>.5).map(a=>a.id));
    const solution={status:'planned',optimal:true,actions:order.filter(id=>chosen.has(id)),
      reviews:w.reviews.filter((_,i)=>(result.Columns['r'+i]?.Primal||0)>.5).map(r=>r.id).sort(),
      progress:optimum[0],reviewCost:optimum[1],effort:optimum[2]};
    if(this.cacheResults&&this.maxCacheEntries){this.cache.set(key,structuredClone(solution));while(this.cache.size>this.maxCacheEntries)this.cache.delete(this.cache.keys().next().value);}
    return {...solution,stats:stats()};
  }
}
