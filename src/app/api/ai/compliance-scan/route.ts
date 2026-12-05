import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { groq, GROQ_MODELS } from "@/lib/groq";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getActor } from "@/lib/workflow";

async function handlePOST(req: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json(
      { error: "Sign in to review wording." },
      { status: 401 },
    );
  if (!["admin", "compliance_reviewer", "provider_owner"].includes(actor.role))
    return NextResponse.json(
      { error: "Review access required." },
      { status: 403 },
    );
  try {
    const { text, entityType, entityId, autoQueue } = await req.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Text string is required for compliance scanning" },
        { status: 400 },
      );
    }

    const systemPrompt = `You are the MedBridge India Regulatory Compliance AI Inspector.
You evaluate medical content against Indian Medical Council (Professional Conduct, Etiquette and Ethics) Regulations and PRD compliance standards:
1. Prohibit commercial superlatives: "best", "no. 1", "top doctor in India", "guaranteed cure", "100% success", "miracle".
2. Prohibit unverified outcome claims: Success rate percentages must not be promised or inferred.
3. Commercial firewall: Claims must be objective, factual, credential-focused (degrees, years experience, accreditations).

Evaluate the provided text and return ONLY a valid JSON object matching:
{
  "compliance_status": "CLEAN" | "FLAGGED_SUPERLATIVE" | "FLAGGED_UNVERIFIED_CLAIM",
  "has_violations": boolean,
  "violations": [
    { "term": "string", "reason": "string", "suggested_reword": "string" }
  ],
  "reworded_compliant_text": "string with all non-compliant superlative or outcome claims replaced with neutral, factual medical descriptions",
  "regulatory_citation": "Indian Medical Council Ethics Regulations 2002, Clause 6.1"
}

Do not include markdown codeblocks or text outside the JSON object.`;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODELS.REASONING_AGENT,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Text to inspect:\n"""\n${text}\n"""` },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const rawResponse = completion.choices[0]?.message?.content || "{}";
    const analysis = JSON.parse(rawResponse);
    if (
      typeof analysis.has_violations !== "boolean" ||
      typeof analysis.reworded_compliant_text !== "string"
    )
      throw new Error(
        "No usable wording suggestion was returned. Review the text manually.",
      );
    if (autoQueue)
      return NextResponse.json(
        { error: "Save the profile to submit it for review." },
        { status: 400 },
      );

    return NextResponse.json({ success: true, analysis });
  } catch (error: any) {
    console.error("Compliance Scan Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to scan compliance" },
      { status: 500 },
    );
  }
}

export const POST = withAiSession(handlePOST);
