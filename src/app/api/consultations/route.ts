import { after } from "next/server";
import { processConsultationMail } from "@/lib/consultation-mail";
import { NextRequest, NextResponse } from "next/server";
import {
  consultationActor,
  consultationList,
  readConsultation,
  consultAction,
  consultFailure,
} from "@/lib/consultations";
import { validStart } from "@/lib/consultation-policy";
export async function GET(req: NextRequest) {
  try {
    const a = await consultationActor(),
      id = req.nextUrl.searchParams.get("id");
    after(async () => {
      await processConsultationMail().catch(() => {});
    });
    return NextResponse.json(
      id
        ? { appointment: await readConsultation(a, id), actor: a }
        : {
            appointments: await consultationList(
              a,
              req.nextUrl.searchParams.get("caseId") || undefined,
            ),
            actor: a,
          },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return consultFailure(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const a = await consultationActor(),
      b = await req.json();
    if (b.action === "attendance") {
      if (!["attended","patient_no_show","provider_no_show"].includes(b.status) ||
          typeof b.note !== "string" || b.note.trim().length < 5 || b.note.length > 1000)
        return NextResponse.json({error:"Check attendance status and evidence."},{status:400});
      await readConsultation(a, b.id);
      const { db } = await import("@/lib/consultations");
      const r = await db.rpc("mb_attendance", {
        p_actor: a.id,
        p_id: b.id,
        p_status: b.status,
        p_note: typeof b.note === "string" ? b.note : "",
      });
      if (r.error) throw Error(r.error.message);
      return NextResponse.json({ saved: true });
    }
    if (!["schedule", "cancel", "complete"].includes(b.action))
      throw Error("Choose an appointment action.");
    const existing = await readConsultation(a, b.id);
    if (b.action === "schedule") {
      b.startsAt = validStart(b.startsAt);
      try {
        new Intl.DateTimeFormat("en", { timeZone: b.timezone });
      } catch {
        throw Error("Choose a valid timezone.");
      }
    }
    if (b.action === "complete" && (!b.notes?.trim() || b.notes.length > 10000))
      throw Error("Enter a consultation summary of up to 10,000 characters.");
    if (
      b.action === "complete" &&
      a.role !== "admin" &&
      a.role !== "doctor" &&
      a.role !== "provider_owner" &&
      !(a.staff_capabilities || []).some(
        (g: any) =>
          g.hospital_id === existing.hospital_id && g.capability === "clinical",
      )
    )
      throw Error("Clinical completion permission required.");
    const appointment = await consultAction(a, b.action, b);
    if (["cancel", "complete", "schedule"].includes(b.action)) {
      const { closeLiveRoom } = await import("@/lib/livekit");
      await closeLiveRoom(
        b.action === "schedule" ? existing : appointment,
      ).catch(() => {});
    }
    return NextResponse.json({ appointment });
  } catch (e) {
    return consultFailure(e);
  }
}
