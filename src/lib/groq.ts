import Groq from 'groq-sdk';
import { supabaseAdmin } from './supabase/admin';

export const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
});

export const GROQ_MODELS = {
  REASONING_AGENT: 'openai/gpt-oss-120b',
  FAST_COPILOT: 'openai/gpt-oss-20b',
};

// Tool definitions for Groq function calling in Agent 1 (Patient AI Assistant)
export const patientAssistantTools: Groq.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search_hospitals',
      description: 'Search accredited hospitals in India by city, specialty, accreditation (JCI, NABH), or keyword. Grounded in live database.',
      parameters: {
        type: 'object',
        properties: {
          city: {
            type: 'string',
            description: 'City name in India (e.g., Delhi, Mumbai, Chennai, Bangalore, Gurgaon)',
          },
          accreditation: {
            type: 'string',
            description: 'Accreditation standard (e.g., JCI, NABH)',
          },
          searchTerm: {
            type: 'string',
            description: 'Keyword to match hospital name or specialty (e.g., cardiac, oncology, orthopedics, transplant)',
          },
        },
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
  {
    type: 'function',
    function: {
      name: 'create_or_update_case',
      description: 'Save or update patient intake details into a live MedBridge India Case.',
      parameters: {
        type: 'object',
        properties: {
          condition_summary: {
            type: 'string',
            description: 'Concise summary of patient condition, diagnosis, and requested treatment',
          },
          target_specialty: {
            type: 'string',
            description: 'Primary medical specialty',
          },
          preferred_cities: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of preferred Indian cities',
          },
          budget_usd: {
            type: 'number',
            description: 'Estimated patient budget in USD',
          },
          urgency_level: {
            type: 'string',
            enum: ['routine', 'urgent'],
            description: 'Urgency level',
          },
        },
        required: ['condition_summary', 'target_specialty'],
      },
    },
  },
];

// Tool execution handlers using live Supabase data
export async function executeTool(name: string, args: any) {
  try {
    if (name === 'search_hospitals') {
      let query = supabaseAdmin
        .from('hospitals')
        .select('id, name, slug, city, accreditations, bed_count, public_rating, public_review_count, image_url, verification')
        .limit(6);

      if (args.city) {
        query = query.ilike('city', `%${args.city}%`);
      }
      if (args.searchTerm) {
        query = query.or(`name.ilike.%${args.searchTerm}%,summary.ilike.%${args.searchTerm}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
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
        query = query.ilike('city', `%${args.city}%`);
      }
      if (args.searchTerm) {
        query = query.or(`full_name.ilike.%${args.searchTerm}%,areas_of_expertise.cs.{${args.searchTerm}}`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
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
      return data || [];
    }

    if (name === 'create_or_update_case') {
      // Find default demo patient or create intake record
      const { data: demoPatient } = await supabaseAdmin
        .from('user_profiles')
        .select('id')
        .eq('role', 'patient')
        .limit(1)
        .single();

      const caseNumber = `MB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const { data: newCase, error } = await supabaseAdmin
        .from('cases')
        .insert({
          case_number: caseNumber,
          patient_id: demoPatient?.id || '00000000-0000-0000-0000-000000000000',
          stage: '1_new_inquiry',
          tier: 'assisted',
          entry_channel: 'web_ai_chat',
          condition_summary: args.condition_summary,
          target_specialty: args.target_specialty || 'General',
          preferred_cities: args.preferred_cities || ['Delhi'],
          preferred_language: 'English',
          budget_min_usd: args.budget_usd ? Math.round(args.budget_usd * 0.8) : null,
          budget_max_usd: args.budget_usd || null,
          urgency_level: args.urgency_level || 'routine',
          shortlisted_hospital_ids: [],
          shortlisted_doctor_ids: [],
          visa_invitation_status: 'not_requested',
          emergency_flagged: false,
        })
        .select('id, case_number')
        .single();

      if (error) throw error;
      return { success: true, case_number: newCase.case_number, case_id: newCase.id };
    }

    return { error: `Unknown tool: ${name}` };
  } catch (err: any) {
    return { error: err.message || 'Tool execution failed' };
  }
}
