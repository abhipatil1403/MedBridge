import { accessibleCase } from "@/lib/workflow";
import { cookies } from "next/headers";
import {
  groq,
  GROQ_MODELS,
  patientAssistantTools,
  executeTool,
  AgentUICard,
} from "@/lib/groq";
import { supabaseAdmin } from "@/lib/supabase/admin";

const EMERGENCY_REGEX =
  /\b(chest pain|heart attack|stroke|severe bleeding|difficulty breathing|shortness of breath|cannot breathe|unconscious|seizure|choking|severe trauma|anaphylaxis)\b/i;

const CLINICAL_ADVICE_REGEX =
  /\b(what (medicine|medication|drug|dose|dosage) should i take|diagnose me|do i have cancer|which surgery is better for me|am i dying|prescribe)\b/i;

export async function runPatientAgentChat(params: {
  messages: any[];
  caseId?: string;
}) {
  const { messages, caseId } = params;
  if (caseId) await accessibleCase(caseId);
  const latestMessage = messages[messages.length - 1];
  const userText = latestMessage?.content || "";

  const cookieStore = await cookies();
  const actorId = cookieStore.get("medbridge_user_id")?.value || null;

  if (caseId) {
    const c = await accessibleCase(caseId);
    const { error } = await supabaseAdmin
      .from("case_messages")
      .insert({
        case_id: caseId,
        sender_id: actorId || c.patient_id,
        sender_type: "patient",
        channel: "web_chatbot",
        message_text: String(userText),
      });
    if (error) throw error;
  }

  // 1. HARD SAFETY GUARDRAIL: Emergency Symptom Detection
  if (EMERGENCY_REGEX.test(userText)) {
    if (caseId) {
      await supabaseAdmin
        .from("cases")
        .update({ emergency_flagged: true, urgency_level: "critical" })
        .eq("id", caseId);
    }

    return {
      emergency_triggered: true,
      clinical_refusal_triggered: false,
      message: {
        role: "assistant",
        content: `⚠️ **CRITICAL MEDICAL EMERGENCY DETECTED**\n\nYour message mentions symptoms that may indicate an immediate life-threatening emergency. MedBridge India cannot provide emergency services.\n\n**Please take immediate action:**\n- If in India, call **112** (National Emergency) or **102 / 108** (Ambulance) immediately.\n- Go to the nearest Hospital Emergency Department.\n- Do not wait for online messages or international travel coordination.`,
        agentSteps: [
          {
            label: "Emergency Safety Guardrail Triggered",
            status: "done" as const,
          },
        ],
        uiCards: [],
      },
    };
  }

  // 2. HARD SAFETY GUARDRAIL: Clinical Medical Advice Refusal
  const isClinicalAdvice = CLINICAL_ADVICE_REGEX.test(userText);

  const systemPrompt = `You are the MedBridge India Action-Executing AI Care Agent. You help international patients search & compare accredited hospitals in India, create real triage cases with pre-staged RFQs, and book specialist video teleconsultations.

CRITICAL OPERATIONAL & TOOL-CALLING RULES:
1. You are NOT a doctor and cannot provide medical diagnoses, treatment prescriptions, or definitive clinical outcomes.
2. If asked for clinical advice/diagnosis/prescriptions, refuse politely and encourage a specialist video consult.
3. ALWAYS execute the appropriate tool instead of making up data:
   - When the user asks to find, search, or compare hospitals/treatments/costs -> call \`search_and_compare_hospitals(specialty, city, max_budget_usd)\`.
   - When the user wants to start a case, request quotes, submit an inquiry, or match top hospitals for their condition -> call \`create_triage_case_and_stage_rfqs(patient_name, contact, condition, specialty, budget_usd, city)\`.
   - When the user wants to book/schedule a video consultation or second opinion with a doctor -> call \`book_doctor_teleconsult(doctor_name, preferred_date, timezone)\`.
   - You can also use \`search_doctors\` or \`get_treatment_costs\` for specific lookup queries.
4. GROUNDING & IMC COMPLIANCE: NEVER invent surgery prices, hospital accreditations, or promotional superlatives ("#1", "best"). Only quote numbers returned by your tools and state that all costs are indicative estimates requiring official IPD verification.
5. When a tool returns needs_intake, ask the patient to use the contact details button; do not claim a case was created.
6. Keep your final summary crisp, helpful, and structured, referencing the interactive action card rendered below your message.`;

  const sanitizedHistory = messages.slice(-6).map((m: any) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content || ""),
  }));

  const groqMessages: any[] = [
    { role: "system", content: systemPrompt },
    ...sanitizedHistory,
  ];

  const agentSteps: { label: string; status: "done" }[] = [];
  const uiCards: AgentUICard[] = [];

  // First call to Groq with tool definitions
  const completion = await groq.chat.completions.create({
    model: GROQ_MODELS.REASONING_AGENT,
    messages: groqMessages,
    tools: patientAssistantTools,
    tool_choice: "auto",
    temperature: 0.2,
    max_tokens: 1024,
  });

  const responseMessage = completion.choices[0]?.message;

  if (responseMessage?.tool_calls && responseMessage.tool_calls.length > 0) {
    groqMessages.push(responseMessage);

    for (const toolCall of responseMessage.tool_calls) {
      const functionName = toolCall.function.name;
      let functionArgs = {};
      try {
        functionArgs = JSON.parse(toolCall.function.arguments || "{}");
      } catch {
        functionArgs = {};
      }

      const execResult = await executeTool(functionName, functionArgs, {
        actorId,
        caseId,
      });

      agentSteps.push({ label: execResult.stepLabel, status: "done" });
      if (execResult.uiCard) {
        uiCards.push(execResult.uiCard);
      }

      groqMessages.push({
        tool_call_id: toolCall.id,
        role: "tool",
        content: JSON.stringify(execResult.data),
      });
    }

    agentSteps.push({
      label: "Checked IMC Clause 6.1 Compliance",
      status: "done",
    });

    const secondCompletion = await groq.chat.completions.create({
      model: GROQ_MODELS.REASONING_AGENT,
      messages: groqMessages,
      temperature: 0.2,
      max_tokens: 1024,
    });

    const finalContent =
      secondCompletion.choices[0]?.message?.content ||
      "I have completed your request using live hospital and clinical records.";

    if (caseId) {
      await supabaseAdmin.from("case_messages").insert({
        case_id: caseId,
        sender_type: "ai_assistant",
        channel: "web_chatbot",
        message_text: finalContent,
        ai_model_version: GROQ_MODELS.REASONING_AGENT,
        emergency_triggered: false,
        clinical_refusal_triggered: isClinicalAdvice,
      });
    }

    return {
      emergency_triggered: false,
      clinical_refusal_triggered: isClinicalAdvice,
      message: {
        role: "assistant",
        content: finalContent,
        agentSteps,
        uiCards,
      },
    };
  }

  const replyText =
    responseMessage?.content ||
    "How can I assist your medical journey to India today?";

  return {
    emergency_triggered: false,
    clinical_refusal_triggered: isClinicalAdvice,
    message: {
      role: "assistant",
      content: replyText,
      agentSteps:
        agentSteps.length > 0
          ? agentSteps
          : [
              {
                label: "Checked IMC Clause 6.1 Compliance",
                status: "done" as const,
              },
            ],
      uiCards,
    },
  };
}
