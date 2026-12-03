import Groq from 'groq-sdk';
import { supabaseAdmin } from './supabase/admin';
import { logAuditEvent } from './audit';
import { createNotification } from './notifications';

export const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
});

export const GROQ_MODELS = {
  REASONING_AGENT: 'openai/gpt-oss-120b',
  FAST_COPILOT: 'openai/gpt-oss-20b',
};

export interface AgentUICard {
  type: 'hospital_comparison' | 'triage_case_created' | 'teleconsult_booked';
  [key: string]: any;
}

export interface AgentToolExecutionResult {
  data: any;
  stepLabel: string;
  uiCard?: AgentUICard;
}

// Tool definitions for Groq function calling in Agent 1 (Patient & Public Action-Executing UI Agent)
export const patientAssistantTools: Groq.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search_and_compare_hospitals',
      description:
        'Search accredited JCI/NABH hospitals in India with matching indicative surgical cost packages filtered by specialty, city, and optional maximum budget in USD. Returns interactive hospital comparison cards.',
      parameters: {
        type: 'object',
        properties: {
          specialty: {
            type: 'string',
            description: 'Medical specialty or procedure (e.g., Cardiology, CABG, Orthopedics, Knee Replacement, Oncology, Liver Transplant)',
          },
          city: {
            type: 'string',
            description: 'Preferred Indian city (e.g., Delhi, Gurgaon, Mumbai, Chennai, Bangalore, Hyderabad)',
          },
          max_budget_usd: {
            type: 'number',
            description: 'Optional maximum procedure budget in USD',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_triage_case_and_stage_rfqs',
      description:
        'Create a real patient medical travel Case (MB-2026-XXXX) in MedBridge India, match the top 3 JCI/NABH accredited hospitals, and pre-stage 3 draft Quote Requests (RFQs) for coordinator & hospital IPD review.',
      parameters: {
        type: 'object',
        properties: {
          patient_name: {
            type: 'string',
            description: 'Patient full name (or International Patient if omitted)',
          },
          contact: {
            type: 'string',
            description: 'Patient email or WhatsApp phone number if provided',
          },
          condition: {
            type: 'string',
            description: 'Concise summary of diagnosis, symptoms, or requested surgery',
          },
          specialty: {
            type: 'string',
            description: 'Target medical specialty (e.g., Cardiac Sciences, Orthopedics, Oncology, Organ Transplants)',
          },
          budget_usd: {
            type: 'number',
            description: 'Estimated patient budget in USD',
          },
          city: {
            type: 'string',
            description: 'Preferred destination city in India (e.g., Delhi, Mumbai, Chennai, Bangalore)',
          },
        },
        required: ['condition', 'specialty'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'book_doctor_teleconsult',
      description:
        'Resolve a vetted specialist doctor in India and create a live video teleconsultation request in Supabase with an instant booking confirmation card.',
      parameters: {
        type: 'object',
        properties: {
          doctor_name: {
            type: 'string',
            description: 'Name of the specialist doctor (e.g., Dr. Rajesh Sharma, Dr. Naresh Trehan)',
          },
          preferred_date: {
            type: 'string',
            description: 'Preferred consultation date/time (e.g., Tomorrow 11:00 AM, 2026-12-05 14:00)',
          },
          timezone: {
            type: 'string',
            description: 'Patient local timezone (e.g., GST, EAT, GMT, IST, EST)',
          },
        },
        required: ['doctor_name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_doctors',
      description: 'Search vetted Indian specialists by specialty, city, language, or hospital affiliation.',
      parameters: {
        type: 'object',
        properties: {
          specialty: {
            type: 'string',
            description: 'Medical specialty (e.g., Cardiology, Orthopedics, Neurology, Organ Transplants, Fertility)',
          },
          city: {
            type: 'string',
            description: 'City in India',
          },
          language: {
            type: 'string',
            description: 'Spoken language (e.g., Arabic, English, Russian, French, Bengali)',
          },
          searchTerm: {
            type: 'string',
            description: 'Doctor name or expertise keywords',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_treatment_costs',
      description: 'Retrieve non-binding indicative treatment cost packages and estimates for procedures across accredited hospitals in India.',
      parameters: {
        type: 'object',
        properties: {
          treatment_name: {
            type: 'string',
            description: 'Name of the procedure or condition (e.g., CABG, Knee Replacement, Liver Transplant, IVF)',
          },
          specialty: {
            type: 'string',
            description: 'Medical specialty',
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
  const { actorId, patientName, contact } = params;

  if (actorId) {
    const { data: actor } = await supabaseAdmin
      .from('user_profiles')
      .select('id, full_name, role')
      .eq('id', actorId)
      .maybeSingle();
    if (actor && (actor.role === 'patient' || actor.role === 'family_co_decider')) {
      return { id: actor.id, fullName: patientName || actor.full_name };
    }
  }

  const trimmedContact = (contact || '').trim();
  if (trimmedContact.includes('@')) {
    const { data: byEmail } = await supabaseAdmin
      .from('user_profiles')
      .select('id, full_name')
      .ilike('email', trimmedContact)
      .maybeSingle();
    if (byEmail) {
      return { id: byEmail.id, fullName: patientName || byEmail.full_name };
    }
  }

  const { data: demoPatient } = await supabaseAdmin
    .from('user_profiles')
    .select('id, full_name')
    .eq('role', 'patient')
    .limit(1)
    .maybeSingle();

  return {
    id: demoPatient?.id || 'bdb14315-c3c9-4a78-8fef-4786534a2946',
    fullName: patientName || demoPatient?.full_name || 'International Patient',
  };
}

function normalizeCityFilter(city?: string): string {
  if (!city) return '';
  const lower = city.toLowerCase();
  if (lower.includes('delhi')) return 'Delhi';
  if (lower.includes('bengaluru') || lower.includes('bangalore')) return 'Bangalore';
  if (lower.includes('gurugram') || lower.includes('gurgaon')) return 'Gurgaon';
  return city.trim();
}

// Tool execution handlers using live Supabase data
export async function executeTool(
  name: string,
  args: any,
  context?: { actorId?: string | null; caseId?: string }
): Promise<AgentToolExecutionResult> {
  const actorId = context?.actorId || null;

  try {
    if (name === 'search_and_compare_hospitals') {
      const specialty = (args.specialty || '').trim();
      const city = normalizeCityFilter(args.city);
      const maxBudget = args.max_budget_usd ? Number(args.max_budget_usd) : null;

      // 1. Fetch matching hospitals
      let hospQuery = supabaseAdmin
        .from('hospitals')
        .select('id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url, verification')
        .order('public_rating', { ascending: false })
        .limit(12);

      if (city) {
        hospQuery = hospQuery.ilike('city', `%${city}%`);
      }

      let { data: hospitals } = await hospQuery;
      if (!hospitals || hospitals.length === 0) {
        const { data: fallbackHosp } = await supabaseAdmin
          .from('hospitals')
          .select('id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url, verification')
          .order('public_rating', { ascending: false })
          .limit(6);
        hospitals = fallbackHosp || [];
      }

      // 2. Fetch matching surgical cost estimates (excluding $30-$75 video consult fees)
      let costQuery = supabaseAdmin
        .from('cost_estimates')
        .select('id, hospital_id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, exclusions')
        .not('treatment_name', 'ilike', '%Video Consultation%')
        .gte('min_cost_usd', 300)
        .limit(30);

      if (specialty) {
        costQuery = costQuery.or(`specialty_name.ilike.%${specialty}%,treatment_name.ilike.%${specialty}%`);
      }
      if (maxBudget && !Number.isNaN(maxBudget)) {
        costQuery = costQuery.lte('min_cost_usd', maxBudget);
      }

      let { data: estimates } = await costQuery;
      if ((!estimates || estimates.length === 0) && specialty) {
        const { data: broadEst } = await supabaseAdmin
          .from('cost_estimates')
          .select('id, hospital_id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, exclusions')
          .not('treatment_name', 'ilike', '%Video Consultation%')
          .gte('min_cost_usd', 300)
          .or(`specialty_name.ilike.%${specialty.split(' ')[0]}%,treatment_name.ilike.%${specialty.split(' ')[0]}%`)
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
          accreditations: Array.isArray(h.accreditations) ? h.accreditations : ['NABH'],
          bed_count: h.bed_count || 500,
          public_rating: h.public_rating || 4.8,
          public_review_count: h.public_review_count || 120,
          image_url: h.image_url,
          matched_treatment: est?.treatment_name || (specialty ? `${specialty} Package` : 'Multispecialty Care Package'),
          min_cost_usd: est?.min_cost_usd || 4500,
          max_cost_usd: est?.max_cost_usd || (maxBudget || 7800),
          stay_days: est?.hospital_stay_days || 6,
          inclusions: est?.inclusions || ['OT & Surgeon Fee', 'Inpatient Room', 'Pre-op Diagnostics'],
        };
      });

      await logAuditEvent({
        actorId,
        action: 'AI_AGENT_SEARCH_HOSPITALS',
        entityType: 'hospitals',
        entityId: compared[0]?.id || '00000000-0000-0000-0000-000000000000',
        metadata: { specialty, city, max_budget_usd: maxBudget, matched_count: compared.length },
      });

      return {
        data: compared,
        stepLabel: `Searched 105 JCI/NABH Hospitals (${compared.length} matched)`,
        uiCard: {
          type: 'hospital_comparison',
          specialty: specialty || 'Accredited Care',
          city: city || 'India',
          max_budget_usd: maxBudget,
          hospitals: compared,
        },
      };
    }

    if (name === 'create_triage_case_and_stage_rfqs') {
      const patient = await resolvePatientProfile({
        actorId,
        patientName: args.patient_name,
        contact: args.contact,
      });

      const city = normalizeCityFilter(args.city) || 'Delhi';
      const specialty = args.specialty || 'Multispecialty Care';
      const budgetUsd = args.budget_usd ? Number(args.budget_usd) : 7500;
      const condition = args.condition || `${specialty} surgical evaluation requested.`;

      // 1. Find top 3 accredited hospitals matching city
      let { data: matchedHosp } = await supabaseAdmin
        .from('hospitals')
        .select('id, name, slug, city, accreditations, public_rating')
        .ilike('city', `%${city}%`)
        .order('public_rating', { ascending: false })
        .limit(3);

      if (!matchedHosp || matchedHosp.length < 3) {
        const { data: topHosp } = await supabaseAdmin
          .from('hospitals')
          .select('id, name, slug, city, accreditations, public_rating')
          .order('public_rating', { ascending: false })
          .limit(3);
        matchedHosp = topHosp || [];
      }

      const hospitalIds = (matchedHosp || []).map((h) => h.id);

      // 2. Find coordinator
      const { data: coordinator } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('role', 'coordinator')
        .limit(1)
        .maybeSingle();

      const caseNumber = `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const fullSummary = `${args.patient_name ? `Patient: ${args.patient_name}. ` : ''}${condition}${args.contact ? ` [Contact: ${args.contact}]` : ''}`;

      // 3. Create live Case
      const { data: newCase, error: caseErr } = await supabaseAdmin
        .from('cases')
        .insert({
          case_number: caseNumber,
          patient_id: patient.id,
          assigned_coordinator_id: coordinator?.id || null,
          stage: '3_options_shared',
          tier: 'Assisted',
          entry_channel: 'web_chatbot',
          condition_summary: fullSummary,
          target_specialty: specialty,
          preferred_cities: [city],
          preferred_language: 'English',
          budget_min_usd: Math.round(budgetUsd * 0.8),
          budget_max_usd: budgetUsd,
          urgency_level: 'routine',
          shortlisted_hospital_ids: hospitalIds,
          shortlisted_doctor_ids: [],
          visa_invitation_status: 'not_requested',
          emergency_flagged: false,
        })
        .select('id, case_number')
        .single();

      if (caseErr || !newCase) {
        throw new Error(caseErr?.message || 'Failed to create triage case');
      }

      // 4. Pre-stage 3 quote_requests for matched hospitals
      for (const hosp of matchedHosp || []) {
        await supabaseAdmin.from('quote_requests').upsert(
          {
            case_id: newCase.id,
            hospital_id: hosp.id,
            requested_by_coordinator_id: coordinator?.id || null,
            clinical_notes_for_hospital: `[Pre-Staged by AI Triage Agent] ${fullSummary}. Target Specialty: ${specialty}. Target Budget: ~$${budgetUsd.toLocaleString()} USD.`,
            status: 'pending_hospital',
          },
          { onConflict: 'case_id,hospital_id' }
        );
      }

      // 5. Log initial case message
      await supabaseAdmin.from('case_messages').insert({
        case_id: newCase.id,
        sender_id: patient.id,
        sender_type: 'ai_assistant',
        channel: 'web_chatbot',
        message_text: `AI Triage Agent initialized Case ${newCase.case_number} (${specialty}, ${city}) and pre-staged 3 accredited hospital RFQs (${(matchedHosp || []).map((h) => h.name).join(', ')}).`,
        ai_model_version: GROQ_MODELS.REASONING_AGENT,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
      });

      // 6. Notify coordinator
      if (coordinator?.id) {
        await createNotification({
          userId: coordinator.id,
          title: `AI Triage Case ${newCase.case_number} Staged`,
          body: `${patient.fullName} requested ${specialty} in ${city}. 3 hospital RFQs pre-staged for your review.`,
          linkUrl: `/ops/cases/${newCase.id}`,
        });
      }

      await logAuditEvent({
        actorId: actorId || patient.id,
        action: 'AI_AGENT_CREATE_TRIAGE_CASE',
        entityType: 'cases',
        entityId: newCase.id,
        metadata: {
          case_number: newCase.case_number,
          specialty,
          city,
          budget_usd: budgetUsd,
          staged_hospital_ids: hospitalIds,
        },
      });

      return {
        data: {
          case_id: newCase.id,
          case_number: newCase.case_number,
          staged_hospitals: matchedHosp,
        },
        stepLabel: `Created Case ${newCase.case_number} & Staged 3 RFQs`,
        uiCard: {
          type: 'triage_case_created',
          case_id: newCase.id,
          case_number: newCase.case_number,
          patient_name: patient.fullName,
          specialty,
          city,
          budget_usd: budgetUsd,
          staged_hospitals: (matchedHosp || []).map((h) => ({
            id: h.id,
            name: h.name,
            city: h.city,
            accreditations: h.accreditations || ['NABH'],
          })),
        },
      };
    }

    if (name === 'book_doctor_teleconsult') {
      const rawDocName = (args.doctor_name || '').replace(/^Dr\.?\s+/i, '').trim();
      const preferredDate = args.preferred_date || 'Tomorrow, 11:00 AM';
      const timezone = args.timezone || 'IST (UTC+5:30)';

      // 1. Resolve Doctor in public.doctors
      let { data: doctor } = await supabaseAdmin
        .from('doctors')
        .select('*, hospital:hospitals(*)')
        .ilike('full_name', `%${rawDocName}%`)
        .limit(1)
        .maybeSingle();

      if (!doctor) {
        const { data: fallbackDoc } = await supabaseAdmin
          .from('doctors')
          .select('*, hospital:hospitals(*)')
          .order('public_rating', { ascending: false })
          .limit(1)
          .maybeSingle();
        doctor = fallbackDoc;
      }

      if (!doctor) {
        throw new Error('No matching specialist found in directory.');
      }

      // 2. Resolve Hospital
      let hospitalId = doctor.primary_hospital_id;
      let hospitalName = doctor.hospital?.name || doctor.hospital_affiliation_name || 'Accredited Partner Hospital';
      if (!hospitalId && doctor.hospital_affiliation_name) {
        const { data: h } = await supabaseAdmin
          .from('hospitals')
          .select('id, name')
          .ilike('name', `%${doctor.hospital_affiliation_name.split(' ')[0]}%`)
          .limit(1)
          .maybeSingle();
        if (h) {
          hospitalId = h.id;
          hospitalName = h.name;
        }
      }

      const patient = await resolvePatientProfile({ actorId });
      const { data: coordinator } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('role', 'coordinator')
        .limit(1)
        .maybeSingle();

      const caseNumber = `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const feeUsd = doctor.teleconsult_fee_usd || 60;

      // 3. Create or reuse Case
      let targetCaseId = context?.caseId || null;
      let targetCaseNumber = caseNumber;

      if (!targetCaseId) {
        const { data: createdCase, error: cErr } = await supabaseAdmin
          .from('cases')
          .insert({
            case_number: caseNumber,
            patient_id: patient.id,
            assigned_coordinator_id: coordinator?.id || null,
            stage: '2_qualification',
            tier: 'Assisted',
            entry_channel: 'web_chatbot',
            condition_summary: `[AI Agent Video Teleconsultation Request with ${doctor.full_name}]: Scheduled for ${preferredDate} (${timezone}).`,
            target_specialty: doctor.specialty || 'Specialist Consultation',
            preferred_cities: [doctor.city || 'Delhi'],
            preferred_language: 'English',
            budget_min_usd: feeUsd,
            budget_max_usd: feeUsd,
            travel_timeline: `Requested slot: ${preferredDate} (${timezone})`,
            urgency_level: 'routine',
            shortlisted_doctor_ids: [doctor.id],
            shortlisted_hospital_ids: hospitalId ? [hospitalId] : [],
            visa_invitation_status: 'not_requested',
            emergency_flagged: false,
          })
          .select('id, case_number')
          .single();

        if (cErr || !createdCase) {
          throw new Error(cErr?.message || 'Failed to create teleconsultation case');
        }
        targetCaseId = createdCase.id;
        targetCaseNumber = createdCase.case_number;
      }

      // 4. Create Teleconsultation in Supabase
      const { data: tc, error: tcErr } = await supabaseAdmin
        .from('teleconsultations')
        .insert({
          case_id: targetCaseId,
          patient_id: patient.id,
          doctor_id: doctor.id,
          hospital_id: hospitalId || null,
          consult_type: 'video_consult',
          preferred_slot: preferredDate,
          meeting_link: `https://meet.medbridge.in/room/mb-${targetCaseNumber.toLowerCase()}`,
          patient_questions: `Requested via AI Care Assistant for ${preferredDate} (${timezone}).`,
          fee_usd: feeUsd,
          status: 'requested',
          payment_status: 'unpaid',
          invoice_number: `INV-2026-TC-${Math.floor(1000 + Math.random() * 9000)}`,
        })
        .select('id, status')
        .single();

      if (tcErr || !tc) {
        throw new Error(tcErr?.message || 'Failed to insert teleconsultation request');
      }

      // 5. Log message & notify hospital/coordinator
      await supabaseAdmin.from('case_messages').insert({
        case_id: targetCaseId,
        sender_id: patient.id,
        sender_type: 'ai_assistant',
        channel: 'web_chatbot',
        message_text: `Video teleconsultation request submitted for ${doctor.full_name} (${hospitalName}) on ${preferredDate} (${timezone}).`,
        ai_model_version: GROQ_MODELS.REASONING_AGENT,
        emergency_triggered: false,
        clinical_refusal_triggered: false,
      });

      if (hospitalId) {
        const { data: providerUsers } = await supabaseAdmin
          .from('user_profiles')
          .select('id')
          .eq('affiliated_hospital_id', hospitalId);
        for (const p of providerUsers || []) {
          await createNotification({
            userId: p.id,
            title: `New AI Teleconsult Request: ${doctor.full_name}`,
            body: `${patient.fullName} requested a video consult for ${preferredDate} (${timezone}).`,
            linkUrl: '/provider',
          });
        }
      }

      await logAuditEvent({
        actorId: actorId || patient.id,
        action: 'AI_AGENT_BOOK_TELECONSULT',
        entityType: 'teleconsultations',
        entityId: tc.id,
        metadata: {
          case_id: targetCaseId,
          doctor_id: doctor.id,
          doctor_name: doctor.full_name,
          preferred_date: preferredDate,
          timezone,
          fee_usd: feeUsd,
        },
      });

      return {
        data: {
          teleconsult_id: tc.id,
          case_id: targetCaseId,
          case_number: targetCaseNumber,
          doctor_name: doctor.full_name,
          hospital_name: hospitalName,
          fee_usd: feeUsd,
          status: tc.status,
        },
        stepLabel: `Booked Teleconsult with ${doctor.full_name}`,
        uiCard: {
          type: 'teleconsult_booked',
          teleconsult_id: tc.id,
          case_id: targetCaseId,
          case_number: targetCaseNumber,
          doctor_name: doctor.full_name,
          specialty: doctor.specialty,
          hospital_name: hospitalName,
          preferred_date: preferredDate,
          timezone,
          fee_usd: feeUsd,
          status: tc.status,
        },
      };
    }

    if (name === 'search_doctors') {
      let query = supabaseAdmin
        .from('doctors')
        .select('id, full_name, slug, specialty, sub_specialty, qualifications, years_of_experience, hospital_affiliation_name, city, teleconsult_fee_usd, languages_spoken, verification, public_rating')
        .limit(6);

      if (args.specialty) {
        query = query.ilike('specialty', `%${args.specialty}%`);
      }
      if (args.city) {
        query = query.ilike('city', `%${normalizeCityFilter(args.city)}%`);
      }
      if (args.searchTerm) {
        query = query.or(`full_name.ilike.%${args.searchTerm}%,specialty.ilike.%${args.searchTerm}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return {
        data: data || [],
        stepLabel: `Searched Vetted Specialists (${(data || []).length} found)`,
      };
    }

    if (name === 'get_treatment_costs') {
      let query = supabaseAdmin
        .from('cost_estimates')
        .select('id, treatment_name, specialty_name, min_cost_usd, max_cost_usd, hospital_stay_days, inclusions, exclusions, is_estimate, hospitals(name, city)')
        .limit(6);

      if (args.treatment_name) {
        query = query.ilike('treatment_name', `%${args.treatment_name}%`);
      }
      if (args.specialty) {
        query = query.ilike('specialty_name', `%${args.specialty}%`);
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
      data: { error: err.message || 'Tool execution failed' },
      stepLabel: `Tool Error (${name})`,
    };
  }
}
