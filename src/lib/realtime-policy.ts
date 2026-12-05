export const publicTables = [
  "hospitals",
  "doctors",
  "cost_estimates",
  "treatment_directory",
];
const workflow = [
  "escalations",
  "ai_sessions",
  "ai_messages",
  "recovery_checkins",
  "cases",
  "quotes",
  "quote_requests",
  "teleconsultations",
  "visa_letters",
  "case_messages",
  "case_documents",
  "logistics_tasks",
];
export const roleTables: Record<string, string[]> = {
  patient: workflow,
  coordinator: workflow,
  case_manager: workflow,
  provider_owner: [
    "case_messages",
    "compliance_reviews",
    "cases",
    "quotes",
    "quote_requests",
    "teleconsultations",
    "visa_letters",
    "doctors",
    "hospitals",
  ],
  doctor: ["teleconsultations", "case_messages", "case_documents"],
  local_partner: ["logistics_tasks"],
  compliance_reviewer: [
    "audit_logs",
    "compliance_reviews",
    "compliance_queue",
    "doctors",
    "hospitals",
    "partner_applications",
    "outcome_statistics",
  ],
  admin: [
    ...workflow,
    "audit_logs",
    "partner_applications",
    "compliance_reviews",
    "outcome_statistics",
    "data_sources",
    "specialties",
  ],
};
export function permittedRealtimeTables(requested: string[], role?: string) {
  const allowed = new Set([
    ...publicTables,
    ...(role
      ? [
          "notifications",
          "ai_sessions",
          "ai_messages",
          ...(role === "admin"
            ? Object.values(roleTables).flat()
            : roleTables[role] || []),
        ]
      : []),
  ]);
  return [
    ...new Set(
      requested
        .filter((t) => allowed.has(t))
        .map((t) => (t === "compliance_queue" ? "compliance_reviews" : t)),
    ),
  ];
}
