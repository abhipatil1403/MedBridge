export type IntegrationCategory = "configured_check" | "paid_commercial" | "external_access";

export type IntegrationStatus =
  | "configured"
  | "not_configured"
  | "requires_paid_contract"
  | "requires_external_access";

export type IntegrationSpec = {
  id: string;
  name: string;
  category: IntegrationCategory;
  envVars: string[];
  repoEndpoint?: string;
  freeFallback: string;
  freeFallbackHref: string;
  commercialRequirement: string;
  boundaryNote: string;
};

export type IntegrationReportItem = IntegrationSpec & {
  status: IntegrationStatus;
  missingEnvVars: string[];
};

const INTEGRATION_SPECS: IntegrationSpec[] = [
  // Live-checked adapters already wired in the repository
  {
    id: "supabase_core",
    name: "Supabase PostgreSQL, Auth, Storage & Realtime",
    category: "configured_check",
    envVars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"],
    repoEndpoint: "/api/health",
    freeFallback: "Active platform database, auth, private vault, RLS and cron jobs",
    freeFallbackHref: "/admin",
    commercialRequirement: "Free tier active; paid plan required only beyond storage, compute or egress quotas.",
    boundaryNote: "Service-role key stays strictly server-only.",
  },
  {
    id: "web_push",
    name: "Browser Web Push (VAPID)",
    category: "configured_check",
    envVars: ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT", "CONSULTATION_CRON_SECRET"],
    repoEndpoint: "/api/consultations/reminders",
    freeFallback: "Opt-in generic browser push alerts + in-app notifications",
    freeFallbackHref: "/workspace/care-services",
    commercialRequirement: "₹0 using open-source web-push and existing reminder cron.",
    boundaryNote: "Notifications contain no medical details; actual receipt requires device testing.",
  },
  {
    id: "groq_llm",
    name: "Conversational AI LLM (Groq)",
    category: "configured_check",
    envVars: ["GROQ_API_KEY"],
    repoEndpoint: "/api/ai/orchestrate",
    freeFallback: "Deterministic role-aware actions, navigation and template fallbacks",
    freeFallbackHref: "/ai",
    commercialRequirement: "Free tier supported; paid tokens required for unlimited high-volume generative AI.",
    boundaryNote: "AI never diagnoses, prescribes independently or bypasses role checks.",
  },
  {
    id: "livekit_video",
    name: "Video Consultation Rooms (LiveKit)",
    category: "configured_check",
    envVars: ["LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"],
    repoEndpoint: "/api/consultations/room",
    freeFallback: "Scheduling, room-window guards, summary completion and attendance tracking",
    freeFallbackHref: "/provider",
    commercialRequirement: "Low-volume testing on free tier; managed media relay at scale requires a paid plan.",
    boundaryNote: "Room tokens bind participant identity and schedule version.",
  },
  {
    id: "razorpay_payments",
    name: "Consultation Payment Checkout (Razorpay)",
    category: "configured_check",
    envVars: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"],
    repoEndpoint: "/api/consultations/payment",
    freeFallback: "Scenario budget planner, instalments, refund estimator & manual obligation ledger",
    freeFallbackHref: "/workspace/finance",
    commercialRequirement: "Merchant onboarding + per-transaction gateway charges required for live capture/payouts.",
    boundaryNote: "MedBridge never simulates successful commercial payments.",
  },
  {
    id: "smtp_email",
    name: "Transactional Email (Gmail SMTP / Production Relay)",
    category: "configured_check",
    envVars: ["SMTP_USER", "SMTP_APP_PASSWORD"],
    repoEndpoint: "/api/consultations/staff",
    freeFallback: "In-app notifications, Task inbox, Care operations and browser push",
    freeFallbackHref: "/workspace/inbox",
    commercialRequirement: "Low-volume Gmail SMTP optional; production email at scale requires a paid relay (e.g. Resend/SES/Postmark).",
    boundaryNote: "Free-mode agent-ops disables outbound SMTP automatically.",
  },
  {
    id: "malware_scanner",
    name: "Document Malware Scanning Adapter",
    category: "configured_check",
    envVars: ["REPORT_SCANNER_URL", "REPORT_SCANNER_TOKEN"],
    repoEndpoint: "/api/vault/upload",
    freeFallback: "File type/size limits, isolated private storage buckets and access logs",
    freeFallbackHref: "/profile/reports",
    commercialRequirement: "Self-hosted ClamAV endpoint or paid continuous scanning SaaS.",
    boundaryNote: "Do not mark files malware-free without an active scanner response.",
  },
  {
    id: "whatsapp_click",
    name: "WhatsApp Care Desk Link",
    category: "configured_check",
    envVars: ["NEXT_PUBLIC_CARE_WHATSAPP"],
    repoEndpoint: "/api/webhooks/whatsapp",
    freeFallback: "In-app case messaging and coordinator handoffs",
    freeFallbackHref: "/workspace/support",
    commercialRequirement: "Click-to-chat is free; WhatsApp Business outbound/marketing templates incur Meta charges.",
    boundaryNote: "Opening wa.me prepares a draft and never sends automatically.",
  },
  {
    id: "agent_ops_host",
    name: "Separate Seven-Agent Operations Dashboard",
    category: "configured_check",
    envVars: ["AGENTOPS_DASHBOARD_URL"],
    repoEndpoint: "/admin/agents",
    freeFallback: "Admin pulse summary and operating reports inside /admin",
    freeFallbackHref: "/admin/agents",
    commercialRequirement: "Separate Vercel deployment running within free serverless quotas.",
    boundaryNote: "Human approval remains mandatory before publication or outreach.",
  },

  // Paid commercial services required for full automation
  {
    id: "airline_gds",
    name: "Direct Airline Ticket Issuance & Live Fares (GDS / IATA)",
    category: "paid_commercial",
    envVars: ["AIRLINE_GDS_API_KEY"],
    freeFallback: "Pre-filled external flight search redirects & manual itinerary tracking",
    freeFallbackHref: "/book-flights",
    commercialRequirement: "Paid GDS/consolidator contract (e.g. Amadeus/Sabre/Travelport) and IATA accreditation.",
    boundaryNote: "MedBridge does not issue live tickets or display fabricated airfares.",
  },
  {
    id: "bank_payouts",
    name: "Automated Bank Payouts, Tax Invoicing & International Refunds",
    category: "paid_commercial",
    envVars: ["PAYOUT_PROVIDER_KEY"],
    freeFallback: "Commission calculation, manual reference reconciliation & printable settlement records",
    freeFallbackHref: "/workspace/care-services",
    commercialRequirement: "Merchant payout onboarding (e.g. RazorpayX / Stripe Connect), KYC and banking fees.",
    boundaryNote: "Reconciled statements are internal records, not statutory tax invoices or transfers.",
  },
  {
    id: "sms_otp",
    name: "Production SMS & Phone OTP Delivery",
    category: "paid_commercial",
    envVars: ["SMS_PROVIDER_API_KEY"],
    freeFallback: "Email auth, authenticator MFA and in-app 6-digit pickup verification OTP",
    freeFallbackHref: "/profile/security",
    commercialRequirement: "Per-SMS carrier pricing and DLT/sender registration in India.",
    boundaryNote: "Never sends simulated SMS confirmations.",
  },
  {
    id: "commercial_maps",
    name: "Commercial Maps, Routing & Background Fleet Telemetry",
    category: "paid_commercial",
    envVars: ["MAPS_ROUTING_API_KEY"],
    freeFallback: "OpenStreetMap discovery (25-record samples) & active-trip browser location link",
    freeFallbackHref: "/workspace/desk",
    commercialRequirement: "Paid routing/tiles quota beyond free OSM limits; mobile app needed for guaranteed background GPS.",
    boundaryNote: "Google Maps bulk scraping is prohibited by provider terms.",
  },
  {
    id: "professional_audits",
    name: "Independent Security Audit & Certified Medical Translation",
    category: "paid_commercial",
    envVars: [],
    freeFallback: "Automated RBAC/RLS tests, admin security summary & 16 community/draft locale packs",
    freeFallbackHref: "/admin",
    commercialRequirement: "External qualified security assessors and certified medical translators.",
    boundaryNote: "Technical controls alone do not establish legal regulatory compliance.",
  },

  // External institutional or regulatory access (payment alone cannot unlock)
  {
    id: "hotel_suppliers",
    name: "Direct Third-Party Hotel Reservation API",
    category: "external_access",
    envVars: ["HOTEL_SUPPLIER_API_KEY"],
    freeFallback: "Partner-managed accommodation listings, bookings & recurring blackouts",
    freeFallbackHref: "/partner/services",
    commercialRequirement: "Commercial affiliate/supplier agreement and inventory contract.",
    boundaryNote: "Only real partner-submitted listings appear in the marketplace.",
  },
  {
    id: "gov_evisa",
    name: "Government Medical e-Visa Portal Submission",
    category: "external_access",
    envVars: [],
    freeFallback: "Visa checklists, hospital invitation requests & status/expiry tracking",
    freeFallbackHref: "/medical-visa",
    commercialRequirement: "Authorised government/embassy API access (not publicly sold).",
    boundaryNote: "Patients submit official visa applications directly through government portals.",
  },
  {
    id: "insurer_tpa",
    name: "Real-Time Insurer Eligibility & Cashless Pre-Authorisation",
    category: "external_access",
    envVars: [],
    freeFallback: "Manual insurance claim status tracker & due-date reminders",
    freeFallbackHref: "/workspace/desk",
    commercialRequirement: "Direct insurer/TPA partnership and healthcare data exchange agreement.",
    boundaryNote: "No simulated cashless approvals are generated.",
  },
  {
    id: "his_sync",
    name: "Hospital Information System (HIS / HL7 FHIR) Sync",
    category: "external_access",
    envVars: [],
    freeFallback: "MedBridge-managed admission timeline, bed census & procedure calendar",
    freeFallbackHref: "/workspace/care-services",
    commercialRequirement: "Hospital IT cooperation, security review and interface credentials.",
    boundaryNote: "Internal bed allocations do not overwrite physical hospital EHR systems.",
  },
  {
    id: "medical_registry",
    name: "Official Doctor Registration API & Legal e-Prescription",
    category: "external_access",
    envVars: [],
    freeFallback: "Human-reviewed registration references & non-prescription clinical summaries",
    freeFallbackHref: "/provider-data",
    commercialRequirement: "Official medical council registry access and licensed clinician signing authority.",
    boundaryNote: "Consultation summaries and medication notes are explicitly not signed prescriptions.",
  },
  {
    id: "nationwide_providers",
    name: "Guaranteed Nationwide Verified Provider Dataset",
    category: "external_access",
    envVars: [],
    freeFallback: "OSM discovery, structured official JSON-LD connector & Provider Data Intelligence Centre",
    freeFallbackHref: "/admin",
    commercialRequirement: "Ongoing hospital partnerships, consent and continuous manual verification.",
    boundaryNote: "Map listings are never treated as verified individual doctors or accredited facilities.",
  },
];

export function evaluateIntegrations(
  env: Record<string, string | undefined> = process.env,
): IntegrationReportItem[] {
  return INTEGRATION_SPECS.map((spec) => {
    const missingEnvVars = spec.envVars.filter((key) => !env[key]?.trim());
    let status: IntegrationStatus;
    if (spec.category === "configured_check") {
      status = missingEnvVars.length === 0 ? "configured" : "not_configured";
    } else if (spec.category === "paid_commercial") {
      status = spec.envVars.length > 0 && missingEnvVars.length === 0 ? "configured" : "requires_paid_contract";
    } else {
      status = spec.envVars.length > 0 && missingEnvVars.length === 0 ? "configured" : "requires_external_access";
    }
    return { ...spec, status, missingEnvVars };
  });
}

export function summarizeIntegrations(items: IntegrationReportItem[]) {
  return {
    total: items.length,
    configured: items.filter((i) => i.status === "configured").length,
    notConfigured: items.filter((i) => i.status === "not_configured").length,
    paidRequired: items.filter((i) => i.status === "requires_paid_contract").length,
    externalRequired: items.filter((i) => i.status === "requires_external_access").length,
  };
}
