import nodemailer from "nodemailer";
import { supabaseAdmin as db } from "./supabase/admin";
import { baseUrl } from "./consultations";
import { utcCalendar } from "./consultation-policy";
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function mailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD);
}
export function consultationEmail(c: any, event: string, url: string) {
  const subject = event.startsWith("reminder")
    ? "Reminder: your MedBridge consultation"
    : (
        {
          requested: "Consultation request received",
          scheduled: "Review your consultation time",
          confirmed: "Your consultation is confirmed",
          cancelled: "Consultation cancelled",
          completed: "Consultation summary available",
        } as Record<string, string>
      )[event] || "Your MedBridge appointment";
  const when = c.starts_at
    ? new Intl.DateTimeFormat("en", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: c.timezone || "Asia/Kolkata",
      }).format(new Date(c.starts_at)) +
      " (" +
      (c.timezone || "Asia/Kolkata") +
      ")"
    : "Your specialist will confirm a suitable time.";
  const state =
    c.workflow_state === "awaiting_payment"
      ? "Your provider has offered a time. Sign in to review the appointment and complete payment before the payment window ends."
      : c.status === "confirmed" && c.payment_status === "paid"
        ? "Your appointment is confirmed. Sign in with this email address to open the private consultation room. The room opens 15 minutes before the appointment."
        : event === "cancelled"
          ? "This appointment has been cancelled. If a payment was captured, its refund status is available in the appointment."
          : "Open the appointment to see the latest status and next steps.";
  const text =
    subject +
    "\n\n" +
    when +
    "\n\n" +
    state +
    "\n\n" +
    url +
    "\n\nMedBridge India";
  return {
    subject,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:32px;color:#0b1f3a"><h1 style="font-size:24px;font-weight:500">${escape(subject)}</h1><p>${escape(when)}</p><p style="line-height:1.7">${escape(state)}</p><a style="display:inline-block;padding:12px 20px;background:#0b5c4c;border-radius:24px;color:white;text-decoration:none" href="${escape(url)}">Open appointment</a><p style="color:#738275;font-size:12px;margin-top:28px">MedBridge India · Sign in with the account that received this email.</p></div>`,
  };
}
export async function processConsultationMail() {
  if (!mailConfigured()) return { configured: false, sent: 0 };
  const { data: jobs, error } = await db.rpc("mb_consult_claim_mail");
  if (error) throw Error("The reminder queue could not be loaded.");
  const transport = nodemailer.createTransport({
    pool: true,
    maxConnections: 1,
    maxMessages: 5,
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_APP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  let sent = 0;
  for (const job of jobs || []) {
    try {
      const [{ data: c }, auth] = await Promise.all([
        db
          .from("teleconsultations")
          .select("*")
          .eq("id", job.consultation_id)
          .maybeSingle(),
        db.auth.admin.getUserById(job.recipient_id),
      ]);
      const email = auth.data?.user?.email;
      const reminder = job.event.startsWith("reminder");
      if (
        !c ||
        !email ||
        !auth.data.user?.email_confirmed_at ||
        email.endsWith(".invalid") ||
        job.schedule_version !== c.schedule_version ||
        (reminder &&
          (c.status !== "confirmed" ||
            c.payment_status !== "paid" ||
            Date.parse(c.starts_at) <= Date.now() ||
            Date.now() - Date.parse(job.due_at) > 20 * 60_000)) ||
        (job.event === "requested" && c.workflow_state !== "requested") ||
        (job.event === "scheduled" && c.status === "cancelled")
      ) {
        await db
          .from("consultation_email_queue")
          .update({ status: "skipped", lease_until: null })
          .eq("id", job.id);
        continue;
      }
      const content = consultationEmail(
        job.recipient_id === c.patient_id
          ? { ...c, timezone: c.patient_timezone || c.timezone }
          : c,
        job.event,
        baseUrl() + "/consultations/" + c.id,
      );
      const result = await transport.sendMail({
        from: `MedBridge India <${process.env.SMTP_USER}>`,
        to: email,
        ...content,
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
    } catch {
      await db
        .from("consultation_email_queue")
        .update({
          status: job.attempts >= 8 ? "failed" : "pending",
          due_at: new Date(
            Date.now() + Math.min(60, 2 ** job.attempts) * 60_000,
          ).toISOString(),
          lease_until: null,
          last_error:
            "Email delivery failed. Check Gmail SMTP credentials and retry.",
        })
        .eq("id", job.id);
    }
  }
  transport.close();
  return { configured: true, sent };
}
