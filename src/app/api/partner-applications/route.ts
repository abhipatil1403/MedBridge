import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const clean = (key: string, max = 160) =>
      typeof body[key] === "string" ? body[key].trim().slice(0, max) : "";
    const payload = {
      applicant_name: clean("applicant_name"),
      organization_name: clean("organization_name"),
      email: clean("email", 254).toLowerCase(),
      phone: clean("phone"),
      city: clean("city"),
      country: clean("country"),
      partner_type: clean("partner_type"),
      services: clean("services", 3000),
      status: "pending",
      consent_at: new Date().toISOString(),
    };
    if (
      !payload.applicant_name ||
      !payload.organization_name ||
      !payload.city ||
      !payload.country ||
      !payload.phone ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) ||
      payload.services.length < 20 ||
      ![
        "Transport",
        "Interpretation",
        "Accommodation",
        "Hospital",
        "Care coordination",
      ].includes(payload.partner_type) ||
      body.consent !== "yes"
    )
      return NextResponse.json(
        { error: "Complete all fields and consent to verification." },
        { status: 400 },
      );
    const { data, error } = await supabaseAdmin
      .from("partner_applications")
      .insert(payload)
      .select("id")
      .single();
    if (error) {
      console.error("Partner application persistence failed", error.code);
      return NextResponse.json(
        {
          error:
            "Applications are temporarily unavailable. Your application has not been saved; please try again later.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid application. Please check your details." },
      { status: 400 },
    );
  }
}
