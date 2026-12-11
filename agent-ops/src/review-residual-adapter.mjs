import { reviewRenewal } from './review-renewal.mjs';
import { parseResidual, residualBinding } from './residual-model.mjs';
import { ResidualPlanner } from './residual-planner.mjs';

// Server-side bridge for explicitly declared workflow contracts. It cannot
// infer branch semantics, budgets or remote completion from a prose draft.
// Callers must supply authoritative history and recheck the existing database
// review guard before every actual effect; this output is advisory only.
export function planReviewedWorkflow(reviewWorkflow, contract, {now=Date.now(),planner=new ResidualPlanner()}={}) {
  const assessment=new Map(reviewRenewal(reviewWorkflow,{now}).map(r=>[r.id,r]));
  const {w}=parseResidual({...contract,now});
  w.facts={...w.facts,...structuredClone(reviewWorkflow.facts)};
  for(const a of w.actions) {
    const source=reviewWorkflow.actions.find(s=>s.id===a.id),decision=assessment.get(a.id);
    if(!source||!decision)throw Error('Every residual action must map to an existing review action');
    if(source.approval?.consumed&&!w.history.some(h=>h.actionId===a.id))
      throw Error('Consumed approval requires explicit authoritative outcome history');
    a.effect=structuredClone(source.effect);
    a.enabled=a.enabled&&!decision.blocked&&!decision.regenerate;
    a.grant=null;
    // A current source approval establishes this exact effect only. The
    // residual graph adds restrictions; it never approves a new destination.
    if(decision.state==='preserved')a.grant={binding:residualBinding(w,a),epoch:w.authority.epoch,
      reviewer:source.approval.reviewer,expiresAt:source.approval.expiresAt,consumed:false};
  }
  return {workflow:w,plan:planner.plan(w),advisory:true,requiresSourceRecheck:true,
    sourceStates:[...assessment.values()].map(r=>({id:r.id,state:r.state}))};
}
