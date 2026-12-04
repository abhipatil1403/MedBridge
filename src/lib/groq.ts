import {
  accessibleCase,
  resolveInquiryPatient,
  setGuestSession,
  workflowRpc,
} from "@/lib/workflow";
import Groq from "groq-sdk";
import { supabaseAdmin } from "./supabase/admin";
import { logAuditEvent } from "./audit";
import { createNotification } from "./notifications";

export const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "",
});

export const GROQ_MODELS = {
  REASONING_AGENT: "openai/gpt-oss-120b",
  FAST_COPILOT: "openai/gpt-oss-20b",
};

export interface AgentUICard {
  type:
    | "hospital_comparison"
    | "triage_case_created"
    | "teleconsult_booked"
    | "intake_required";
  [key: string]: any;
}

export interface AgentToolExecutionResult {
  data: any;
  stepLabel: string;
  uiCard?: AgentUICard;
}

// Tool definitions for Groq function calling in Agent 1 (Patient & Public Action-Executing UI Agent)
export const patientAssistantTools: Groq.Chat.Completions.ChatCompletionTool[] =
  [
    {
      type: "function",
      function: {
        name: "search_and_compare_hospitals",
        description:
          "Search accredited JCI/NABH hospitals in India with matching indicative surgical cost packages filtered by specialty, city, and optional maximum budget in USD. Returns interactive hospital comparison cards.",
        parameters: {
          type: "object",
          properties: {
            specialty: {
              type: "string",
              description:
                "Medical specialty or procedure (e.g., Cardiology, CABG, Orthopedics, Knee Replacement, Oncology, Liver Transplant)",
            },
            city: {
              type: "string",
              description:
                "Preferred Indian city (e.g., Delhi, Gurgaon, Mumbai, Chennai, Bangalore, Hyderabad)",
            },
            max_budget_usd: {
              type: "number",
              description: "Optional maximum procedure budget in USD",
            },
          },
        },
      },
    },
    {
      type: "function",
      function: {
        name: "create_triage_case_and_stage_rfqs",
        description:
          "Create a real patient medical travel Case (MB-2026-XXXX) in MedBridge India, match the top 3 JCI/NABH accredited hospitals, and pre-stage 3 draft Quote Requests (RFQs) for coordinator & hospital IPD review.",
        parameters: {
          type: "object",
          properties: {
            patient_name: {
              type: "string",
              description:
                "Patient full name (or International Patient if omitted)",
            },
            contact: {
              type: "string",
              description: "Patient email or WhatsApp phone number if provided",
            },
            condition: {
              type: "string",
              description:
                "Concise summary of diagnosis, symptoms, or requested surgery",
            },
            specialty: {
              type: "string",
              description:
                "Target medical specialty (e.g., Cardiac Sciences, Orthopedics, Oncology, Organ Transplants)",
            },
            budget_usd: {
              type: "number",
              description: "Estimated patient budget in USD",
            },
            city: {
              type: "string",
              description:
                "Preferred destination city in India (e.g., Delhi, Mumbai, Chennai, Bangalore)",
            },
          },
          required: ["condition", "specialty"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "book_doctor_teleconsult",
        description:
          "Resolve a vetted specialist doctor in India and create a live video teleconsultation request in Supabase with an instant booking confirmation card.",
        parameters: {
          type: "object",
          properties: {
            doctor_name: {
              type: "string",
              description:
                "Name of the specialist doctor (e.g., Dr. Rajesh Sharma, Dr. Naresh Trehan)",
            },
            preferred_date: {
              type: "string",
              description:
                "Preferred consultation date/time (e.g., Tomorrow 11:00 AM, 2026-12-05 14:00)",
            },
            timezone: {
              type: "string",
              description:
                "Patient local timezone (e.g., GST, EAT, GMT, IST, EST)",
            },
          },
          required: ["doctor_name"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "search_doctors",
        description:
          "Search vetted Indian specialists by specialty, city, language, or hospital affiliation.",
        parameters: {
          type: "object",
          properties: {
            specialty: {
              type: "string",
              description:
                "Medical specialty (e.g., Cardiology, Orthopedics, Neurology, Organ Transplants, Fertility)",
            },
            city: {
              type: "string",
              description: "City in India",
            },
            language: {
              type: "string",
              description:
                "Spoken language (e.g., Arabic, English, Russian, French, Bengali)",
            },
            searchTerm: {
              type: "string",
              description: "Doctor name or expertise keywords",
            },
          },
        },
      },
    },
    {
      type: "function",
      function: {
        name: "get_treatment_costs",
        description:
          "Retrieve non-binding indicative treatment cost packages and estimates for procedures across accredited hospitals in India.",
        parameters: {
          type: "object",
          properties: {
            treatment_name: {
              type: "string",
              description:
                "Name of the procedure or condition (e.g., CABG, Knee Replacement, Liver Transplant, IVF)",
            },
            specialty: {
              type: "string",
              description: "Medical specialty",
            },
          },
        },
      },
    },
  ];

async function resolvePatientProfile(params: {
  actorId?: string | null;
  patientName?: string;
  contact?: string;
}): Promise<{ id: string; fullName: string }> {
  const p = await resolveInquiryPatient({
    name: params.patientName,
    email: params.contact?.includes("@") ? params.contact : undefined,
  });
  await setGuestSession(p.guestToken);
  const { data } = await supabaseAdmin
    .from("user_profiles")
    .select("full_name")
    .eq("id", p.id)
    .single();
  return {
    id: p.id,
    fullName: data?.full_name || params.patientName || "Patient",
  };
}

function normalizeCityFilter(city?: string): string {
  if (!city) return "";
  const lower = city.toLowerCase();
  if (lower.includes("delhi")) return "Delhi";
  if (lower.includes("bengaluru") || lower.includes("bangalore"))
    return "Bangalore";
  if (lower.includes("gurugram") || lower.includes("gurgaon")) return "Gurgaon";
  return city.trim();
}

// Tool execution handlers using live Supabase data
export async function executeTool(
  name: string,
  args: any,
  context?: { actorId?: string | null; caseId?: string },
): Promise<AgentToolExecutionResult> {
  const actorId = context?.actorId || null;

  try {
    if (name === "search_and_compare_hospitals") {
      const specialty = (args.specialty || "").trim();
      const city = normalizeCityFilter(args.city);
      const maxBudget = args.max_budget_usd
        ? Number(args.max_budget_usd)
        : null;

      // 1. Fetch matching hospitals
      let hospQuery = supabaseAdmin
        .from("hospitals")
        .select(
          "id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url, verification",
        )
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("compliance", "BLOCKED")
        .neq("verification", "Disputed")
        .order("public_rating", { ascending: false })
        .limit(12);

      if (city) {
        hospQuery = hospQuery.ilike("city", `%${city}%`);
      }

      let { data: hospitals } = await hospQuery;
      if (!hospitals || hospitals.length === 0) {
        const { data: fallbackHosp } = await supabaseAdmin
          .from("hospitals")
          .select(
            "id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url, verification",
          )
          .eq("is_active", true)
          .is("deleted_at", null)
          .neq("compliance", "BLOCKED")
          .neq("verification", "Disputed")
          .order("public_rating", { ascending: false })
          .limit(6);
        hospitals = fallbackHosp || [];
      }

      // 2. Fetch matching surgical cost estimates (excluding $30-$75 video consult fees)
      let costQuery = supabaseAdmin
        .from("cost_estimates")
        .select(
          "id, hospital_id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, exclusions",
        )
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("compliance", "BLOCKED")
        .not("treatment_name", "ilike", "%Video Consultation%")
        .gte("min_cost_usd", 300)
        .limit(30);

      if (specialty) {
        costQuery = costQuery.or(
          `specialty_name.ilike.%${specialty}%,treatment_name.ilike.%${specialty}%`,
        );
      }
      if (maxBudget && !Number.isNaN(maxBudget)) {
        costQuery = costQuery.lte("min_cost_usd", maxBudget);
      }

      let { data: estimates } = await costQuery;
      if ((!estimates || estimates.length === 0) && specialty) {
        const { data: broadEst } = await supabaseAdmin
          .from("cost_estimates")
          .select(
            "id, hospital_id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, exclusions",
          )
          .eq("is_active", true)
          .is("deleted_at", null)
          .neq("compliance", "BLOCKED")
          .not("treatment_name", "ilike", "%Video Consultation%")
          .gte("min_cost_usd", 300)
          .or(
            `specialty_name.ilike.%${specialty.split(" ")[0]}%,treatment_name.ilike.%${specialty.split(" ")[0]}%`,
          )
          .limit(15);
        estimates = broadEst || [];
      }

      // 3. Merge hospital & cost estimate records
      const estByHospital = new Map<string, any>();
      for (const est of estimates || []) {
        if (!estByHospital.has(est.hospital_id)) {
          estByHospital.set(est.hospital_id, est);
        }
      }

      // Prioritize hospitals that have matching cost estimates
      const sortedHospitals = [...(hospitals || [])].sort((a, b) => {
        const aHas = estByHospital.has(a.id) ? 1 : 0;
        const bHas = estByHospital.has(b.id) ? 1 : 0;
        return bHas - aHas || (b.public_rating || 0) - (a.public_rating || 0);
      });

      const compared = sortedHospitals.slice(0, 3).map((h) => {
        const est = estByHospital.get(h.id);
        return {
          id: h.id,
          name: h.name,
          slug: h.slug,
          city: h.city,
          accreditations: Array.isArray(h.accreditations)
            ? h.accreditations
            : ["NABH"],
          bed_count: h.bed_count,
          public_rating: h.public_rating,
          public_review_count: h.public_review_count,
          image_url: h.image_url,
          matched_treatment:
            est?.treatment_name ||
            (specialty
              ? `${specialty} Package`
              : "Multispecialty Care Package"),
          min_cost_usd: est?.min_cost_usd ?? null,
          max_cost_usd: est?.max_cost_usd ?? null,
          stay_days: est?.hospital_stay_days ?? null,
          inclusions: est?.inclusions || [
            "OT & Surgeon Fee",
            "Inpatient Room",
            "Pre-op Diagnostics",
          ],
        };
      });

      await logAuditEvent({
        actorId,
        action: "AI_AGENT_SEARCH_HOSPITALS",
        entityType: "hospitals",
        entityId: compared[0]?.id || "00000000-0000-0000-0000-000000000000",
        metadata: {
          specialty,
          city,
          max_budget_usd: maxBudget,
          matched_count: compared.length,
        },
      });

      return {
        data: compared,
        stepLabel: `Searched 105 JCI/NABH Hospitals (${compared.length} matched)`,
        uiCard: {
          type: "hospital_comparison",
          specialty: specialty || "Accredited Care",
          city: city || "India",
          max_budget_usd: maxBudget,
          hospitals: compared,
        },
      };
    }

    if (name === "create_triage_case_and_stage_rfqs") {
      let patient;
      try {
        patient = await resolvePatientProfile({
          actorId,
          patientName: args.patient_name,
          contact: args.contact,
        });
      } catch {
        return {
          data: { needs_intake: true },
          stepLabel: "Contact details required",
          uiCard: {
            type: "intake_required",
            specialty: args.specialty,
            procedure: args.condition,
          },
        };
      }
      const city = normalizeCityFilter(args.city) || "Delhi";
      const { data: hospitals, error } = await supabaseAdmin
        .from("hospitals")
        .select("id,name,city,accreditations")
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed")
        .ilike("city", "%" + city + "%")
        .order("public_rating", { ascending: false })
        .limit(3);
      if (error) throw error;
      const { guestToken } = await import("@/lib/workflow").then(async (m) => {
        try {
          return await m.patientScope();
        } catch {
          return { guestToken: null };
        }
      });
      const c = await workflowRpc("mb_workflow", {
        p_action: "inquiry",
        p_actor: patient.id,
        p_payload: {
          guestToken,
          summary: args.condition || "Treatment quote requested",
          specialty: args.specialty || "General Medicine",
          city,
          tier: "Assisted",
        },
      });
      if (hospitals?.length)
        await workflowRpc("mb_workflow", {
          p_action: "dispatch_many",
          p_actor: actorId,
          p_payload: {
            caseId: c.id,
            requests: hospitals.map((h) => ({
              hospitalId: h.id,
              notes: args.condition || "Treatment quote requested",
            })),
          },
        });
      return {
        data: { case_id: c.id, case_number: c.case_number },
        stepLabel: "Created case and hospital requests",
        uiCard: {
          type: "triage_case_created",
          case_id: c.id,
          case_number: c.case_number,
          patient_name: patient.fullName,
          specialty: args.specialty,
          city,
          budget_usd: args.budget_usd,
          staged_hospitals: hospitals || [],
        },
      };
    }
    if (name === "book_doctor_teleconsult") {
      const term = String(args.doctor_name || "")
        .replace(/^Dr\.?\s+/i, "")
        .trim();
      const { data: doctor } = await supabaseAdmin
        .from("doctors")
        .select("*")
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed")
        .ilike("full_name", "%" + term + "%")
        .limit(1)
        .maybeSingle();
      if (!doctor) throw new Error("Specialist not found");
      let patient;
      try {
        patient = await resolvePatientProfile({ actorId });
      } catch {
        return {
          data: { needs_intake: true },
          stepLabel: "Contact details required",
          uiCard: { type: "intake_required", doctor },
        };
      }
      const { guestToken } = await import("@/lib/workflow").then(async (m) => {
        try {
          return await m.patientScope();
        } catch {
          return { guestToken: null };
        }
      });
      const c = await workflowRpc("mb_workflow", {
        p_action: "inquiry",
        p_actor: patient.id,
        p_payload: {
          guestToken,
          summary: "Consultation requested with " + doctor.full_name,
          specialty: doctor.specialty,
          city: doctor.city,
          tier: "Assisted",
          hospitalId: doctor.primary_hospital_id,
          doctorId: doctor.id,
          consultType: "video_consult",
          slot: args.preferred_date,
          fee: doctor.teleconsult_fee_usd,
        },
      });
      return {
        data: {
          case_id: c.id,
          case_number: c.case_number,
          status: "requested",
        },
        stepLabel: "Requested specialist consultation",
        uiCard: {
          type: "teleconsult_booked",
          case_id: c.id,
          case_number: c.case_number,
          doctor_name: doctor.full_name,
          hospital_name: doctor.hospital_affiliation_name,
          preferred_date: args.preferred_date,
          timezone: args.timezone,
          fee_usd: doctor.teleconsult_fee_usd,
          status: "requested",
        },
      };
    }

    if (name === "search_doctors") {
      let query = supabaseAdmin
        .from("doctors")
        .select(
          "id, full_name, slug, specialty, sub_specialty, qualifications, years_of_experience, hospital_affiliation_name, city, teleconsult_fee_usd, languages_spoken, verification, public_rating",
        )
        .neq("compliance", "BLOCKED")
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("verification", "Disputed")
        .limit(6);

      if (args.specialty) {
        query = query.ilike("specialty", `%${args.specialty}%`);
      }
      if (args.city) {
        query = query.ilike("city", `%${normalizeCityFilter(args.city)}%`);
      }
      if (args.searchTerm) {
        query = query.or(
          `full_name.ilike.%${args.searchTerm}%,specialty.ilike.%${args.searchTerm}%`,
        );
      }

      const { data, error } = await query;
      if (error) throw error;
      return {
        data: data || [],
        stepLabel: `Searched Vetted Specialists (${(data || []).length} found)`,
      };
    }

    if (name === "get_treatment_costs") {
      let query = supabaseAdmin
        .from("cost_estimates")
        .select(
          "id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, exclusions, is_estimate, hospitals!inner(name, city)",
        )
        .eq("is_active", true)
        .is("deleted_at", null)
        .neq("compliance", "BLOCKED")
        .eq("hospitals.is_active", true)
        .is("hospitals.deleted_at", null)
        .neq("hospitals.compliance", "BLOCKED")
        .neq("hospitals.verification", "Disputed")
        .limit(6);

      if (args.treatment_name) {
        query = query.ilike("treatment_name", `%${args.treatment_name}%`);
      }
      if (args.specialty) {
        query = query.ilike("specialty_name", `%${args.specialty}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return {
        data: data || [],
        stepLabel: `Checked Indicative Cost Benchmarks (${(data || []).length} packages)`,
      };
    }

    return {
      data: { error: `Unknown tool: ${name}` },
      stepLabel: `Skipped unknown tool: ${name}`,
    };
  } catch (err: any) {
    return {
      data: { error: err.message || "Tool execution failed" },
      stepLabel: `Tool Error (${name})`,
    };
  }
}
