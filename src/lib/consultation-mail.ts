import { localizeMail } from "./localized-mail";
import nodemailer from "nodemailer";
import { supabaseAdmin as db } from "./supabase/admin";
import { baseUrl } from "./consultations";
import { utcCalendar } from "./consultation-policy";
import { gmailSettings, gmailTransportOptions, mailFailure } from "./gmail";
import {
  consultationEmail,
  consultationMailRecipient,
  currentConsultationMail,
} from "./consultation-email-content";
export { consultationEmail } from "./consultation-email-content";
export function mailConfigured() {
  return gmailSettings().configured;
}
export async function processConsultationMail() {
  if (!mailConfigured()) return { configured: false, sent: 0 };
  const { data: jobs, error } = await db.rpc("mb_consult_claim_mail");
  if (error) throw Error("The reminder queue could not be loaded.");
  const transport = nodemailer.createTransport({
    ...gmailTransportOptions(),
    pool: true,
    maxConnections: 1,
    maxMessages: 5,
  });
  let sent = 0;
  for (const job of jobs || []) {
    let dispatchStarted = false;
    try {
      const [appointment, auth, profile] = await Promise.all([
        db
          .from("teleconsultations")
          .select(
            "*,patient:user_profiles!patient_id(full_name),doctor:doctors(full_name),hospital:hospitals(name),case:cases(case_number)",
          )
          .eq("id", job.consultation_id)
          .maybeSingle(),
        db.auth.admin.getUserById(job.recipient_id),
        db
          .from("user_profiles")
          .select(
            "id,role,full_name,is_active,affiliated_doctor_id,affiliated_hospital_id,preferred_language,timezone",
          )
          .eq("id", job.recipient_id)
          .maybeSingle(),
      ]);
      if (appointment.error || profile.error)
        throw Error("Appointment email details could not be loaded.");
      if (auth.error && auth.error.status !== 404)
        throw Error("The email account could not be verified.");
      const c = appointment.data;
      if (c?.patient_subject_name && c.patient)
        c.patient.full_name = c.patient_subject_name;
      const recipient = c ? consultationMailRecipient(c, profile.data) : null;
      const email = auth.data?.user?.email;
      const reminder = job.event.startsWith("reminder");
      if (
        !c ||
        !recipient ||
        !email ||
        !auth.data.user?.email_confirmed_at ||
        email.endsWith(".invalid") ||
        !currentConsultationMail(c, job)
      ) {
        await db
          .from("consultation_email_queue")
          .update({ status: "skipped", lease_until: null })
          .eq("id", job.id);
        continue;
      }
      const content = consultationEmail(
        c,
        job.event,
        baseUrl() + "/consultations/" + c.id,
        recipient,
      );
      dispatchStarted = true;
      const result = await transport.sendMail({
        from: `MedBridge India <${gmailSettings().user}>`,
        to: email,
        ...localizeMail(
          content,
          profile.data?.preferred_language,
          job.event,
          baseUrl() + "/consultations/" + c.id,
        ),
        messageId: `<consultation-${job.id}@medbridge>`,
        ...(reminder || job.event === "confirmed"
          ? {
              attachments: [
                {
                  filename: "consultation.ics",
                  content: utcCalendar(c, baseUrl()),
                  contentType: "text/calendar; charset=utf-8",
                },
              ],
            }
          : {}),
      });
      await db
        .from("consultation_email_queue")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          provider_id: result.messageId,
          lease_until: null,
          last_error: null,
        })
        .eq("id", job.id);
      sent++;
    } catch (error) {
      await db
        .from("consultation_email_queue")
        .update({
          status: dispatchStarted
            ? "unknown"
            : job.attempts >= 8
              ? "failed"
              : "pending",
          due_at: new Date(
            Date.now() + Math.min(60, 2 ** job.attempts) * 60_000,
          ).toISOString(),
          lease_until: null,
          last_error: mailFailure(error).message,
        })
        .eq("id", job.id);
    }
  }
  transport.close();
  return { configured: true, sent };
}
