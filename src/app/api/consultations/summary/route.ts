import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  readConsultation,
  db,
  consultFailure,
} from "@/lib/consultations";
const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export async function GET(req: NextRequest) {
  try {
    const a = await consultationActor(),
      c = await readConsultation(a, req.nextUrl.searchParams.get("id"));
    if (!c.doctor_summary_notes)
      throw Error("No completed specialist summary is available.");
    const versions = await db
      .from("consultation_note_versions")
      .select("version,created_at")
      .eq("consultation_id", c.id)
      .order("version", { ascending: false });
    if (versions.error) throw Error("Review history unavailable.");
    return new NextResponse(
      `<!doctype html><html lang="en"><meta charset="utf-8"><title>Specialist review</title><style>body{font:16px system-ui;max-width:800px;margin:40px auto;padding:24px;color:#0b1f3a}pre{font:inherit;white-space:pre-wrap;line-height:1.8}button{padding:12px}@media print{button{display:none}}</style><h1>Specialist review</h1><p>MedBridge India · ${esc(c.id)}</p><p>Patient: ${esc(c.patient?.full_name)}<br>Specialist: ${esc(c.doctor?.full_name)}<br>Hospital: ${esc(c.hospital?.name)}</p><p>Version ${versions.data[0]?.version || 1} · ${esc(versions.data[0]?.created_at || "")}</p><h2>Recorded specialist summary</h2><pre>${esc(c.doctor_summary_notes)}</pre><p>This is the summary recorded by the authorised provider in your appointment workspace. It is not an automatically generated prescription or a claim of a cryptographic medical signature. Discuss questions or changes with your treating clinician.</p><button onclick="print()">Print / save PDF</button></html>`,
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'",
        },
      },
    );
  } catch (e) {
    return consultFailure(e);
  }
}
