import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";
import { queueProfileReview } from "@/lib/profile-review";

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

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      fullName.length > 200 ||
      typeof specialty !== "string" ||
      !specialty.trim() ||
      !hospitalId
    ) {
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

    if (!hosp) throw new Error("Hospital not found.");
    for (const value of [yearsOfExperience, teleconsultFeeUsd])
      if (
        value != null &&
        (!Number.isFinite(Number(value)) || Number(value) < 0)
      )
        throw new Error("Check experience and consultation fee.");
    const hospitalName = hosp.name;
    const city = hosp?.city || "Delhi";
    const country = hosp?.country || "India";

    const baseSlug = slugify(fullName);
    const slug = `${baseSlug}-${slugify(city)}-${Date.now().toString().slice(-4)}`;

    const doctorPayload = {
      full_name: fullName,
      professional_summary:
        typeof body.bio === "string" ? body.bio.trim() : null,
      registration_number:
        typeof body.registrationNumber === "string"
          ? body.registrationNumber.trim()
          : null,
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
      verification: "Disputed",
      is_claimed: true,
      is_sponsored: false,
      public_rating: null,
      public_review_count: 0,
      source_url:
        hosp?.source_url ||
        `${process.env.NEXT_PUBLIC_SITE_URL || "https://medbridge-five-eta.vercel.app"}/provider`,
      source_tier: "Tier 3",
      retrieved_at: new Date().toISOString(),
      compliance: "CLEAN",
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

    try {
      await queueProfileReview(
        actor.id,
        "doctor",
        newDoc.id,
        body.bio?.trim() ? "professional_summary" : "qualifications",
        body.bio?.trim() || qualifications || `${fullName} · ${specialty}`,
        "New specialist profile",
      );
    } catch (error) {
      await supabaseAdmin.from("doctors").delete().eq("id", newDoc.id);
      throw error;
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
        review_status: "pending",
      },
    });

    return NextResponse.json({
      success: true,
      doctor: newDoc,
      complianceNotice:
        "Saved for review. The profile appears publicly after approval.",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
