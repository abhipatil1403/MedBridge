import assert from 'node:assert/strict';
import {NodeResidualSMT,shutdownResidualSMT} from '../src/residual-smt.mjs';
import {residualStress} from '../research/residual-scenarios.mjs';
import {oracleAssess} from '../research/residual-oracle.mjs';

if(typeof global.gc!=='function')throw Error('Run with node --expose-gc');
const backend=new NodeResidualSMT({maxPrograms:2,timeoutMs:2000});
// Exercise finalizers while the solver is on its worker thread. This regression
// guards against the binding assertion seen in the discarded 4.15.4 long run.
const timer=setInterval(()=>global.gc(),20);
try {
  for(let iteration=0;iteration<64;iteration++) {
    const w=residualStress(iteration%2?8:12,true);
    if(iteration%3===0)w.facts.task0++;
    const p=await backend.plan(w,{reset:iteration%5===0});
    assert.equal(p.status,'planned',p.reason);assert(oracleAssess(w,p.actions,p.reviews).safe);
    assert.equal(p.progress,w.actions.length);
  }
  console.log('64 solver/finalizer lifecycle cases passed');
} finally {clearInterval(timer);await backend.close();await shutdownResidualSMT();}
