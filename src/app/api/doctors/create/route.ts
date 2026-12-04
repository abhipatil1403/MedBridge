import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";
import { groq, GROQ_MODELS } from "@/lib/groq";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["provider_owner", "admin"]);
    const body = await req.json();
    const {
      fullName,
      specialty,
      subSpecialty,
      qualifications,
      yearsOfExperience,
      languagesSpoken,
      areasOfExpertise,
      teleconsultFeeUsd,
      hospitalId,
    } = body;

    if (!fullName || !specialty || !hospitalId) {
      return NextResponse.json(
        { error: "fullName, specialty, and hospitalId are required" },
        { status: 400 },
      );
    }

    if (actor.role !== "admin" && actor.affiliated_hospital_id !== hospitalId)
      throw new Error(
        "You can only add specialists to your affiliated hospital.",
      );
    const cookieStore = await cookies();
    const actorId = actor.id;

    // 1. Fetch Hospital to get name and city
    const { data: hosp } = await supabaseAdmin
      .from("hospitals")
      .select("name, city, country, source_url")
      .eq("id", hospitalId)
      .single();

    const hospitalName = hosp?.name || "Partner Hospital";
    const city = hosp?.city || "Delhi";
    const country = hosp?.country || "India";

    // 2. Groq Compliance Pre-Scan on qualifications and areas of expertise (Clause 6.1)
    let complianceFlag: "CLEAN" | "FLAGGED_SUPERLATIVE" = "CLEAN";
    let complianceViolationText = "";

    try {
      const textToScan = `${fullName} ${qualifications || ""} ${subSpecialty || ""} ${(areasOfExpertise || []).join(", ")}`;
      const completion = await groq.chat.completions.create({
        model: GROQ_MODELS.FAST_COPILOT,
        messages: [
          {
            role: "system",
            content: `You are the MedBridge Compliance Inspector. Check if this text contains forbidden medical marketing superlatives ("best", "no. 1", "top doctor", "100% cure", "guaranteed"). Return JSON: {"has_superlative": boolean, "flagged_phrase": string}`,
          },
          { role: "user", content: textToScan },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
      });
      const res = JSON.parse(completion.choices[0]?.message?.content || "{}");
      if (res.has_superlative) {
        complianceFlag = "FLAGGED_SUPERLATIVE";
        complianceViolationText =
          res.flagged_phrase || "Commercial superlative detected";
      }
    } catch (e: any) {
      console.warn("Groq compliance pre-scan notice:", e.message);
    }

    const baseSlug = slugify(fullName);
    const slug = `${baseSlug}-${slugify(city)}-${Date.now().toString().slice(-4)}`;

    const doctorPayload = {
      full_name: fullName,
      slug,
      specialty,
      sub_specialty: subSpecialty || null,
      qualifications: qualifications || null,
      years_of_experience:
        yearsOfExperience == null ? null : Number(yearsOfExperience),
      primary_hospital_id: hospitalId,
      hospital_affiliation_name: hospitalName,
      city,
      country,
      languages_spoken: languagesSpoken || [],
      areas_of_expertise: areasOfExpertise || [specialty],
      teleconsult_fee_usd:
        teleconsultFeeUsd == null ? null : Number(teleconsultFeeUsd),
      image_url: null,
      verification: "Unverified (scraped)",
      is_claimed: true,
      is_sponsored: false,
      public_rating: null,
      public_review_count: 0,
      source_url:
        hosp?.source_url ||
        `${process.env.NEXT_PUBLIC_SITE_URL || "https://medbridge-five-eta.vercel.app"}/provider`,
      source_tier: "Tier 3",
      retrieved_at: new Date().toISOString(),
      compliance: complianceFlag === "CLEAN" ? "CLEAN" : "FLAGGED_SUPERLATIVE",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: newDoc, error: docError } = await supabaseAdmin
      .from("doctors")
      .insert(doctorPayload)
      .select("*")
      .single();

    if (docError) {
      return NextResponse.json({ error: docError.message }, { status: 500 });
    }

    // 3. If flagged, automatically queue in compliance_reviews
    if (complianceFlag !== "CLEAN") {
      await supabaseAdmin.from("compliance_reviews").insert({
        entity_type: "doctor",
        entity_id: newDoc.id,
        review_reason: "Superlative in newly added physician roster bio",
        flagged_text: complianceViolationText,
        status: "pending",
      });
    }

    // 4. Audit log
    await logAuditEvent({
      actorId,
      action: "DOCTOR_ROSTER_ADDED",
      entityType: "doctors",
      entityId: newDoc.id,
      metadata: {
        doctor_name: fullName,
        hospital_id: hospitalId,
        compliance_status: complianceFlag,
      },
    });

    return NextResponse.json({
      success: true,
      doctor: newDoc,
      complianceNotice:
        complianceFlag !== "CLEAN"
          ? "Flagged for compliance review (Clause 6.1)"
          : "Saved to roster; clinical credentials require review",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
