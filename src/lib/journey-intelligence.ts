export type JourneyMilestone = {
  id: string;
  label: string;
  done: boolean;
  detail?: string;
};

export type JourneyProgress = {
  percent: number;
  completed: number;
  total: number;
  milestones: JourneyMilestone[];
  nextAction: { title: string; detail: string; href: string };
};

export function computeJourneyProgress(input: {
  caseId: string;
  documentCount: number;
  verifiedQuoteCount: number;
  acceptedQuoteCount: number;
  latestHospitalEvent: string | null;
  visaStatus: string | null;
  completedVisits: number;
  openObligations: number;
  overdueCount: number;
}): JourneyProgress {
  const stage = input.latestHospitalEvent;
  const admitted = ["admitted", "treatment", "discharge", "follow_up", "reviewed"].includes(stage || "");
  const discharged = ["discharge", "follow_up", "reviewed"].includes(stage || "");
  const scheduled = stage === "scheduled" || admitted;
  const requested = stage === "request" || scheduled;
  const followedUp = ["follow_up", "reviewed"].includes(stage || "");
  const milestones: JourneyMilestone[] = [
    { id: "case", label: "Case created", done: true },
    { id: "docs", label: "Medical reports uploaded", done: input.documentCount > 0, detail: `${input.documentCount} file${input.documentCount === 1 ? "" : "s"}` },
    { id: "quotes", label: "Verified hospital quotes received", done: input.verifiedQuoteCount > 0, detail: `${input.verifiedQuoteCount} verified` },
    { id: "accept", label: "Treatment quote accepted", done: input.acceptedQuoteCount > 0 },
    { id: "request", label: "Admission requested", done: requested },
    { id: "scheduled", label: "Admission scheduled", done: scheduled },
    { id: "admitted", label: "Hospital care completed or active", done: admitted },
    { id: "discharge", label: "Discharged", done: discharged },
    { id: "followup", label: "Follow-up & recovery review", done: followedUp || input.completedVisits > 0 },
  ];
  const completed = milestones.filter((m) => m.done).length;
  const total = milestones.length;
  const percent = Math.round((completed / total) * 100);

  let nextAction = {
    title: "Keep recovery check-ins updated",
    detail: "Review your follow-up dates and daily assessments with your care team.",
    href: "/workspace/care-services",
  };
  if (input.overdueCount > 0) {
    nextAction = {
      title: `Review ${input.overdueCount} overdue item${input.overdueCount === 1 ? "" : "s"}`,
      detail: "Open your task inbox or upcoming activities below to resolve overdue deadlines.",
      href: "/workspace/inbox",
    };
  } else if (input.documentCount === 0) {
    nextAction = {
      title: "Upload medical reports",
      detail: "Share current reports in your private vault so hospitals can prepare an accurate quotation.",
      href: `/patient/cases/${input.caseId}`,
    };
  } else if (input.verifiedQuoteCount === 0) {
    nextAction = {
      title: "Await verified hospital quotations",
      detail: "Your coordinator reviews hospital submissions before releasing quotes here.",
      href: `/patient/cases/${input.caseId}`,
    };
  } else if (input.acceptedQuoteCount === 0) {
    nextAction = {
      title: "Compare and accept a quotation",
      detail: "Check inclusions, exclusions and validity dates below before accepting.",
      href: `/patient/cases/${input.caseId}?tab=quotes`,
    };
  } else if (!requested || stage === "withdrawn") {
    nextAction = {
      title: "Request admission with your accepted hospital",
      detail: "Use the accepted quote card below to propose your preferred admission window.",
      href: `/workspace/journey?case=${input.caseId}`,
    };
  } else if (input.visaStatus !== "issued" && input.visaStatus !== "approved" && !admitted) {
    nextAction = {
      title: "Confirm medical visa checklist and invitation letter",
      detail: "Track visa updates in your service desk and review official embassy requirements.",
      href: "/workspace/desk",
    };
  } else if (input.openObligations > 0) {
    nextAction = {
      title: "Review pending payment obligations",
      detail: `${input.openObligations} open financial obligation${input.openObligations === 1 ? "" : "s"} linked to your account.`,
      href: "/workspace/finance",
    };
  } else if (discharged && !followedUp) {
    nextAction = {
      title: "Schedule post-discharge follow-up",
      detail: "Confirm rehabilitation plans and follow-up review dates with your specialist.",
      href: "/workspace/care-services",
    };
  }

  return { percent, completed, total, milestones, nextAction };
}

export type DocumentCheckItem = {
  id: string;
  label: string;
  found: boolean;
  hint: string;
};

export function checkDocumentChecklist(
  specialty: string | null | undefined,
  documents: { doc_category?: string | null; file_name?: string | null }[],
): DocumentCheckItem[] {
  const haystack = documents
    .map((d) => `${d.doc_category || ""} ${d.file_name || ""}`.toLowerCase())
    .join(" | ");
  const has = (rx: RegExp) => rx.test(haystack);
  const spec = String(specialty || "").toLowerCase();

  const items: DocumentCheckItem[] = [
    {
      id: "medical_report",
      label: "Recent clinical report or discharge summary",
      found: has(/medical_report|report|summary|discharge|clinic|history/),
      hint: "Usually requested for initial hospital review.",
    },
    {
      id: "passport",
      label: "Passport copy (patient and attendants)",
      found: has(/passport|visa_doc|travel_id/),
      hint: "Needed for hospital visa invitation letters.",
    },
    {
      id: "labs",
      label: "Recent lab results or blood work",
      found: has(/lab|blood|pathology|cbc|biochem|test/),
      hint: "Helps specialists refine estimates and prep.",
    },
    {
      id: "photo",
      label: "Passport-sized photograph",
      found: has(/photo|headshot|portrait/),
      hint: "Often requested for e-Medical visa files.",
    },
  ];
  if (/card|heart|cabg|angio|valve/.test(spec)) {
    items.push({
      id: "cardiac_imaging",
      label: "ECG, Echo or angiography report",
      found: has(/ecg|echo|angio|coronary|card/),
      hint: "Commonly requested for cardiac planning.",
    });
  } else if (/ortho|knee|hip|spine|joint|neuro|stroke/.test(spec)) {
    items.push({
      id: "imaging",
      label: "X-ray, MRI or CT imaging report",
      found: has(/xray|x-ray|mri|ct|scan|imaging|radiolog/),
      hint: "Commonly requested for orthopaedic or neurological care.",
    });
  } else if (/onco|cancer|tumor|chemo/.test(spec)) {
    items.push({
      id: "biopsy",
      label: "Biopsy / histopathology and staging scan",
      found: has(/biopsy|histo|pet|stage|onco|path/),
      hint: "Commonly requested for oncology review.",
    });
  }
  return items;
}

export type TimelineActivity = {
  id: string;
  kind: "consultation" | "transfer" | "booking" | "recovery" | "request";
  title: string;
  status: string;
  at: string | null;
  overdue: boolean;
  href: string;
};

export function buildUnifiedTimeline(input: {
  todayIso: string;
  consultations: { id?: string; consult_type?: string | null; status?: string | null; starts_at?: string | null }[];
  transfers: { id?: string; task_type?: string | null; status?: string | null; scheduled_at?: string | null }[];
  bookings: { id: string; title: string; status: string; due_at?: string | null }[];
  checkins: { id: string; milestone_days: number; status: string; due_on?: string | null }[];
  requests: { id: string; kind: string; state: string; due?: string | null }[];
}): TimelineActivity[] {
  const isPast = (value: string | null | undefined, open: boolean) =>
    Boolean(open && value && value.slice(0, 10) < input.todayIso);

  const items: TimelineActivity[] = [
    ...input.consultations.map((v, i) => ({
      id: `consult:${v.id || i}`,
      kind: "consultation" as const,
      title: `${String(v.consult_type || "Consultation").replaceAll("_", " ")}`,
      status: String(v.status || "pending"),
      at: v.starts_at || null,
      overdue: isPast(v.starts_at, !["completed", "cancelled"].includes(String(v.status || ""))),
      href: v.id ? `/consultations/${v.id}` : "/patient/tools/appointments",
    })),
    ...input.transfers.map((t, i) => ({
      id: `transfer:${t.id || i}`,
      kind: "transfer" as const,
      title: `${String(t.task_type || "Transfer").replaceAll("_", " ")}`,
      status: String(t.status || "assigned"),
      at: t.scheduled_at || null,
      overdue: isPast(t.scheduled_at, !["completed", "cancelled"].includes(String(t.status || ""))),
      href: "/workspace/care-services",
    })),
    ...input.bookings.map((b) => ({
      id: `booking:${b.id}`,
      kind: "booking" as const,
      title: b.title,
      status: b.status,
      at: b.due_at || null,
      overdue: isPast(b.due_at, !["completed", "cancelled", "declined"].includes(b.status)),
      href: `/workspace/services?item=${b.id}`,
    })),
    ...input.checkins.map((r) => ({
      id: `recovery:${r.id}`,
      kind: "recovery" as const,
      title: `Recovery check-in · Day ${r.milestone_days}`,
      status: r.status,
      at: r.due_on || null,
      overdue: isPast(r.due_on, r.status === "pending"),
      href: "/workspace/care",
    })),
    ...input.requests.map((q) => ({
      id: `request:${q.id}`,
      kind: "request" as const,
      title: `Task request · ${q.kind}`,
      status: q.state,
      at: q.due || null,
      overdue: isPast(q.due, q.state === "open"),
      href: "/workspace/inbox",
    })),
  ];

  return items.sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    if (!a.at && !b.at) return 0;
    if (!a.at) return 1;
    if (!b.at) return -1;
    return a.at.localeCompare(b.at);
  });
}

export function summarizeObligations(
  items: { status: string; data?: { amount?: unknown; currency?: unknown } | null }[],
): { openCount: number; totalsByCurrency: Record<string, number> } {
  const open = items.filter(
    (item) => !["paid", "completed", "cancelled", "closed", "resolved"].includes(item.status),
  );
  const totalsByCurrency: Record<string, number> = {};
  for (const item of open) {
    const currency = typeof item.data?.currency === "string" && /^[A-Z]{3}$/.test(item.data.currency)
      ? item.data.currency
      : "";
    const amount = Number(item.data?.amount);
    if (currency && Number.isFinite(amount) && amount > 0) {
      totalsByCurrency[currency] = Math.round(((totalsByCurrency[currency] || 0) + amount) * 100) / 100;
    }
  }
  return { openCount: open.length, totalsByCurrency };
}
