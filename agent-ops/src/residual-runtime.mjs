import { digest } from './review-renewal.mjs';
import { parseResidual, grantCurrent, worlds, evaluateContinuation } from './residual-model.mjs';
import { checkResidualPlan } from './residual-planner.mjs';

// Pure transition helpers, not remote executors. A storage adapter MUST commit
// this snapshot comparison + consumed grant + reservation in one transaction
// before sending. These functions do not claim cross-provider atomicity.
export function reserveResidualAction(input, plan, actionId, occurrenceId) {
  const {w,actions}=parseResidual(input);
  checkResidualPlan(w,plan);
  const a=actions.get(actionId);
  if(!a || !plan.actions.includes(actionId))throw Error('Action is outside the continuation');
  if(!grantCurrent(w,a))throw Error('Current human approval required before dispatch');
  if(w.history.some(h=>h.occurrenceId===occurrenceId))throw Error('Occurrence ID already used');
  for(const world of worlds(w)) {
    const result=evaluateContinuation(w,[actionId],world);
    if(!result.safe)throw Error('Dispatch prerequisites not confirmed: '+result.reason);
  }
  const previousSnapshot=digest(w);
  w.history.push({occurrenceId,actionId,status:'unknown',effect:structuredClone(a.effect),
    uses:structuredClone(a.uses),goals:[...a.goals]});
  a.grant.consumed=true;
  parseResidual(w);
  return {previousSnapshot,workflow:w,intent:{occurrenceId,actionId,effect:a.effect},
    requiresAtomicCompareAndSwap:true};
}

export function settleResidualAttempt(input, occurrenceId, status, evidence) {
  const {w}=parseResidual(input), h=w.history.find(h=>h.occurrenceId===occurrenceId);
  if(!h)throw Error('Unknown occurrence');
  if(!['confirmed','no_effect'].includes(status))throw Error('Settlement must be confirmed or positive no-effect');
  // The connector authenticates and correlates this evidence. A timeout,
  // absence in a listing or an LLM assertion is not acceptable no-effect proof.
  if(!evidence || evidence.occurrenceId!==occurrenceId || typeof evidence.reference!=='string' || !evidence.reference ||
    evidence.kind!==(status==='confirmed'?'authoritative_confirmation':'authoritative_no_effect'))
    throw Error('Correlated authoritative outcome evidence required');
  if(h.status!== 'unknown' && h.status!==status)throw Error('Contradictory settlement requires investigation');
  const previousSnapshot=digest(w), changed=h.status!==status;
  h.status=status;
  // Evidence is returned for an append-only adapter audit record, not silently
  // discarded. No automatic retry or revival of the consumed grant occurs.
  return {previousSnapshot,workflow:w,changed,event:{occurrenceId,status,evidence:structuredClone(evidence)},
    requiresAtomicCompareAndSwap:true};
}
