import { mailConfigured } from "@/lib/consultation-mail";
import nodemailer from "nodemailer";
import { baseUrl } from "@/lib/consultations";
import { NextRequest, NextResponse } from "next/server";
import { consultationActor, db, consultFailure } from "@/lib/consultations";
import { ConsultationError, consultUuid } from "@/lib/consultation-policy";
import {
  gmailSettings,
  gmailTransportOptions,
  verifyGmail,
  GmailError,
} from "@/lib/gmail";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET() {
  try {
    const a = await consultationActor();
    if (a.role !== "admin")
      throw new ConsultationError("Admin access required.", 403);
    const [doctors, people] = await Promise.all([
      db
        .from("doctors")
        .select("id,full_name,primary_hospital_id")
        .eq("is_active", true)
        .is("deleted_at", null)
        .order("full_name"),
      db
        .from("user_profiles")
        .select("id,full_name,email,affiliated_doctor_id")
        .eq("role", "doctor")
        .eq("is_active", true),
    ]);
    if (doctors.error || people.error)
      throw Error("Specialist accounts could not be loaded.");
    return NextResponse.json({ doctors: doctors.data, accounts: people.data });
  } catch (e) {
    return consultFailure(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    const a = await consultationActor();
    if (a.role !== "admin")
      throw new ConsultationError("Admin access required.", 403);
    const b = await req.json();
    if (b.action === "check-email") {
      const status = await verifyGmail();
      return NextResponse.json(
        {
          ...status,
          message:
            "Gmail connection and authentication succeeded. No test email was sent.",
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (b.action === "invite") {
      if (!mailConfigured())
        throw new ConsultationError(
          "Configure Gmail SMTP before sending specialist invitations.",
          503,
        );
      if (
        !consultUuid(b.doctorId) ||
        typeof b.email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)
      )
        throw Error("Choose a specialist and a valid email address.");
      const email = b.email.trim().toLowerCase();
      const { data: doctor } = await db
        .from("doctors")
        .select("id,full_name,primary_hospital_id")
        .eq("id", b.doctorId)
        .eq("is_active", true)
        .is("deleted_at", null)
        .single();
      if (!doctor) throw Error("Specialist unavailable.");
      const { data: existing } = await db
        .from("user_profiles")
        .select("id,role")
        .eq("email", email)
        .maybeSingle();
      if (existing && existing.role !== "doctor")
        throw Error(
          "This email belongs to a different account role. Use a dedicated specialist email.",
        );
      // Verify delivery credentials before creating or changing the specialist account.
      const delivery = await verifyGmail();
      const link = await db.auth.admin.generateLink({
        type: existing ? "magiclink" : "invite",
        email,
      });
      if (link.error || !link.data.user || !link.data.properties.hashed_token)
        throw Error("The specialist invitation could not be prepared.");
      const saved = await db.from("user_profiles").upsert({
        id: link.data.user.id,
        email,
        role: "doctor",
        full_name: doctor.full_name,
        affiliated_doctor_id: doctor.id,
        affiliated_hospital_id: doctor.primary_hospital_id,
        is_active: true,
      });
      if (saved.error) throw saved.error;
      const type = existing ? "magiclink" : "invite";
      const url =
        baseUrl() +
        "/auth/staff-invitation?type=" +
        type +
        "&token_hash=" +
        encodeURIComponent(link.data.properties.hashed_token);
      const smtp = nodemailer.createTransport(
        gmailTransportOptions(delivery.port),
      );
      try {
        await smtp.sendMail({
          from: `MedBridge India <${gmailSettings().user}>`,
          to: email,
          subject: "Your MedBridge specialist workspace",
          text:
            "You have been invited to the MedBridge specialist workspace. Open this private single-use link to set your password and access your appointments: " +
            url +
            "\n\nIf you did not expect this invitation, contact your hospital.",
        });
      } catch (error) {
        throw new GmailError(error);
      } finally {
        smtp.close();
      }
      return NextResponse.json({ invited: true });
    }
    if (!consultUuid(b.doctorId) || !consultUuid(b.accountId))
      throw Error("Choose a specialist and its signed-in account.");
    const [doctor, person] = await Promise.all([
      db
        .from("doctors")
        .select("id,primary_hospital_id")
        .eq("id", b.doctorId)
        .single(),
      db
        .from("user_profiles")
        .select("id,role")
        .eq("id", b.accountId)
        .eq("is_active", true)
        .single(),
    ]);
    const auth = await db.auth.admin.getUserById(b.accountId);
    if (
      doctor.error ||
      person.error ||
      person.data.role !== "doctor" ||
      !auth.data.user
    )
      throw Error("Choose an active specialist sign-in account.");
    const { error } = await db
      .from("user_profiles")
      .update({
        affiliated_doctor_id: doctor.data.id,
        affiliated_hospital_id: doctor.data.primary_hospital_id,
      })
      .eq("id", b.accountId);
    if (error) throw error;
    return NextResponse.json({ linked: true });
  } catch (e) {
    if (e instanceof GmailError) {
      console.error("Specialist invitation SMTP failure", {
        code: e.diagnostic.code,
        smtpCode: e.diagnostic.smtpCode,
        responseCode: e.diagnostic.responseCode,
      });
      return NextResponse.json(
        { error: e.message, ...e.diagnostic },
        { status: e.status, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    return consultFailure(e);
  }
}
