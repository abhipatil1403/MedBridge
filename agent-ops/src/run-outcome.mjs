export function runOutcome(job) {
  const s = job.summary || {};
  const destinations = {
    research: ["providers", "Open provider candidates"], content: ["actions", "Read prepared content drafts"],
    outreach: ["outreach", "Open campaigns and contacts"], finance: ["finance", "Open finance findings"],
    enquiries: ["enquiries", "Open care findings"], partners: ["partners", "Open partner findings"], quality: ["overview", "Open operations overview"],
  };
  let message = job.status === "succeeded" ? "Checks completed. Review the results below." : job.status === "queued" && job.error_code === "SERVERLESS_YIELD" ? "Work is saved for a later scheduled turn. This run has not finished." : job.status === "failed" ? "This run needs attention. Check the issue and retry after fixing it." : "This run has not completed yet.";
  if (job.status === "succeeded") {
    if (job.agent_id === "outreach") message = !s.campaigns ? "No active campaigns. Create a campaign and add contacts with documented permission before this agent can prepare introductions." : !s.eligible_contacts ? "No eligible contacts matched the active campaigns. Add permitted contacts or review the campaign audience." : `${s.drafted || 0} introduction drafts prepared for review. Existing drafts are not duplicated.`;
    if (job.agent_id === "content") message = !s.briefs ? "No queued content briefs. Accept relevant evidence, create a brief, and queue content generation." : `${s.drafted || 0} drafts prepared; ${s.blocked || 0} briefs need accepted evidence. Open drafts to read and edit the content.`;
    if (job.agent_id === "research") message = `${s.sources || 0} registered sources checked; ${s.new_or_changed_evidence || 0} reference records added or changed; ${s.provider_candidates || 0} provider candidates staged or seen again; ${s.source_failures || 0} source attempts failed. Provider review holds directory discoveries. Evidence library holds research references.`;
  }
  const labels = { sources: "Sources checked", new_or_changed_evidence: "Evidence added or changed", source_failures: "Source failures", campaigns: "Active campaigns", eligible_contacts: "Eligible contacts", drafted: "Drafts prepared", briefs: "Briefs checked", blocked: "Briefs blocked", consultations: "Appointments checked", reminder_drafts: "Reminder drafts", pending_payments: "Payment records checked", gateway_reads: "Gateway checks", discrepancies: "Discrepancies", portal_obligations: "Portal obligations checked", failed_runs: "Failed runs found", actions_checked: "Actions checked", sources_checked: "Sources checked" };
  return { message, destination: destinations[job.agent_id] || ["actions", "Open review inbox"], metrics: Object.entries(s).filter(([,v]) => typeof v === "number" || typeof v === "boolean").map(([k,v]) => [labels[k] || k.replaceAll("_", " "), v]) };
}
