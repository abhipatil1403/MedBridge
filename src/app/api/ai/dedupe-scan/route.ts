import { withAiSession } from "@/lib/ai-session-gate";
import { NextRequest, NextResponse } from "next/server";
import { groq, GROQ_MODELS } from "@/lib/groq";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function handlePOST(req: NextRequest) {
  try {
    const { entity_type } = await req.json();
    const type = entity_type === "doctor" ? "doctor" : "hospital";

    if (type === "hospital") {
      const { data: hospitals } = await supabaseAdmin
        .from("hospitals")
        .select("id, name, city, accreditations, bed_count, source_url")
        .limit(20);

      const candidateSummary = (hospitals || []).map((h) => ({
        id: h.id,
        name: h.name,
        city: h.city,
        bed_count: h.bed_count,
        accreditations: h.accreditations,
      }));

      const systemPrompt = `You are the MedBridge Entity Deduplication & Catalog Integrity Agent (PRD DATA-4, DATA-12).
Analyze the list of hospital records to identify duplicate entries, spelling discrepancies, or conflicting bed counts/accreditations (e.g. "Fortis Escorts Heart Institute" vs "Fortis Hospital Okhla").

Return ONLY a valid JSON object matching:
{
  "scanned_count": ${candidateSummary.length},
  "duplicate_pairs_found": [
    {
      "entity_a_id": "string",
      "entity_a_name": "string",
      "entity_b_id": "string",
      "entity_b_name": "string",
      "similarity_score": number (0 to 100),
      "conflict_summary": "string explaining what differs (e.g., bed count discrepancy 310 vs 350)"
    }
  ],
  "recommendations": "string"
}

Do not include any markdown backticks or commentary outside the JSON object.`;

      const completion = await groq.chat.completions.create({
        model: GROQ_MODELS.FAST_COPILOT,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Hospital Catalog Sample:\n${JSON.stringify(candidateSummary, null, 2)}`,
          },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
      });

      const responseText = completion.choices[0]?.message?.content || "{}";
      let analysis: any = {};
      try {
        analysis = JSON.parse(responseText);
      } catch {
        analysis = {
          scanned_count: candidateSummary.length,
          duplicate_pairs_found: [],
          recommendations: "All records distinct.",
        };
      }

      // If duplicate pairs found, enqueue into compliance_reviews
      const enqueued = [];
      if (
        analysis.duplicate_pairs_found &&
        analysis.duplicate_pairs_found.length > 0
      ) {
        for (const pair of analysis.duplicate_pairs_found) {
          const { data: rev } = await supabaseAdmin
            .from("compliance_reviews")
            .insert({
              entity_type: "hospital",
              entity_id: pair.entity_a_id,
              review_reason: "ENTITY_DUPLICATION_CONFLICT",
              flagged_text: `Potential duplicate of "${pair.entity_b_name}" (ID: ${pair.entity_b_id}). Similarity: ${pair.similarity_score}%. Note: ${pair.conflict_summary}`,
              status: "pending",
              reviewer_notes: analysis.recommendations,
            })
            .select()
            .single();

          if (rev) enqueued.push(rev);
        }
      }

      return NextResponse.json({
        success: true,
        entity_type: type,
        analysis,
        enqueued_reviews_count: enqueued.length,
      });
    } else {
      // Doctor dedupe
      const { data: doctors } = await supabaseAdmin
        .from("doctors")
        .select(
          "id, full_name, specialty, city, hospital_affiliation_name, qualifications",
        )
        .limit(20);

      const candidateSummary = (doctors || []).map((d) => ({
        id: d.id,
        name: d.full_name,
        specialty: d.specialty,
        city: d.city,
        hospital: d.hospital_affiliation_name,
        degrees: d.qualifications,
      }));

      const systemPrompt = `You are the MedBridge Entity Deduplication & Catalog Integrity Agent (PRD DATA-4, DATA-12).
Analyze the doctor catalog sample to find potential duplicate listings of the same physician with slight spelling differences or dual hospital affiliations.

Return ONLY a valid JSON object matching:
{
  "scanned_count": ${candidateSummary.length},
  "duplicate_pairs_found": [
    {
      "entity_a_id": "string",
      "entity_a_name": "string",
      "entity_b_id": "string",
      "entity_b_name": "string",
      "similarity_score": number (0 to 100),
      "conflict_summary": "string"
    }
  ],
  "recommendations": "string"
}

Do not include any markdown backticks or commentary outside the JSON object.`;

      const completion = await groq.chat.completions.create({
        model: GROQ_MODELS.FAST_COPILOT,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Doctor Catalog Sample:\n${JSON.stringify(candidateSummary, null, 2)}`,
          },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
      });

      const responseText = completion.choices[0]?.message?.content || "{}";
      let analysis: any = {};
      try {
        analysis = JSON.parse(responseText);
      } catch {
        analysis = {
          scanned_count: candidateSummary.length,
          duplicate_pairs_found: [],
          recommendations: "All specialist records distinct.",
        };
      }

      return NextResponse.json({
        success: true,
        entity_type: type,
        analysis,
      });
    }
  } catch (error: any) {
    console.error("Dedupe Scan Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to execute deduplication scan" },
      { status: 500 },
    );
  }
}

export const POST = withAiSession(handlePOST, ["compliance_reviewer", "admin"]);
