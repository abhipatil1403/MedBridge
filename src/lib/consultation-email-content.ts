type Named = { full_name?: string | null };
export interface MailAppointment {
  id: string;
  patient_id?: string | null;
  doctor_id: string;
  hospital_id?: string | null;
  consult_type?: string;
  starts_at?: string | null;
  preferred_slot?: string | null;
  timezone?: string | null;
  patient_timezone?: string | null;
  status: string;
  workflow_state?: string;
  payment_status: string;
  payment_due_at?: string | null;
  schedule_version: number;
  doctor_summary_notes?: string | null;
  patient?: Named | null;
  doctor?: Named | null;
  hospital?: { name?: string | null } | null;
  case?: { case_number?: string | null } | null;
}
export interface MailProfile extends Named {
  timezone?: string | null;
  id: string;
  role: string;
  is_active: boolean;
  affiliated_doctor_id?: string | null;
  affiliated_hospital_id?: string | null;
}
export type MailRole = "patient" | "doctor" | "hospital";
export interface MailRecipient {
  timezone?: string;
  role: MailRole;
  name: string;
}
const clean = (value?: string | null) =>
  (value || "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 160);
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

/** Resolve the appointment relationship again at delivery, not just when queued. */
export function consultationMailRecipient(
  c: MailAppointment,
  profile: MailProfile | null,
): MailRecipient | null {
  if (!profile?.is_active) return null;
  const name = clean(profile.full_name);
  if (profile.id === c.patient_id)
    return {
      role: "patient",
      ...(profile.timezone ? { timezone: profile.timezone } : {}),
      name: name || clean(c.patient?.full_name) || "there",
    };
  if (profile.role === "doctor" && profile.affiliated_doctor_id === c.doctor_id)
    return {
      role: "doctor",
      ...(profile.timezone ? { timezone: profile.timezone } : {}),
      name: name || clean(c.doctor?.full_name) || "Doctor",
    };
  if (
    profile.role === "provider_owner" &&
    c.hospital_id &&
    profile.affiliated_hospital_id === c.hospital_id
  )
    return {
      role: "hospital",
      name: name || "hospital team",
      ...(profile.timezone ? { timezone: profile.timezone } : {}),
    };
  return null;
}

/** Never deliver an obsolete confirmation or reminder after a status change. */
export function currentConsultationMail(
  c: MailAppointment,
  job: { event: string; schedule_version: number; due_at: string },
  now = Date.now(),
) {
  if (job.schedule_version !== c.schedule_version) return false;
  if (job.event.startsWith("reminder"))
    return (
      c.consult_type === "video_consult" &&
      c.status === "confirmed" &&
      c.payment_status === "paid" &&
      Date.parse(c.starts_at || "") > now &&
      Number.isFinite(Date.parse(job.due_at)) &&
      now - Date.parse(job.due_at) <= 20 * 60_000
    );
  switch (job.event) {
    case "requested":
      return c.workflow_state === "requested" && c.status === "requested";
    case "scheduled":
      return (
        ["awaiting_payment", "scheduled"].includes(c.workflow_state || "") &&
        !["completed", "cancelled"].includes(c.status)
      );
    case "confirmed":
      return c.status === "confirmed" && c.payment_status === "paid";
    case "cancelled":
      return c.status === "cancelled";
    case "completed":
      return c.status === "completed";
    default:
      return false;
  }
}

function appointmentTime(value: string | null | undefined, timezone: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  let zone = timezone;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
  } catch {
    zone = "Asia/Kolkata";
  }
  return (
    new Intl.DateTimeFormat("en", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: zone,
    }).format(new Date(value)) +
    " (" +
    zone +
    ")"
  );
}

function renderEmail(
  subject: string,
  greeting: string,
  paragraphs: string[],
  details: [string, string][],
  url: string,
  action: string,
  footer = "Sign in with the account that received this email.",
) {
  const text = [
    subject,
    greeting,
    ...paragraphs,
    details.map(([label, value]) => label + ": " + value).join("\n"),
    action + ": " + url,
    "MedBridge India · " + footer,
  ]
    .filter(Boolean)
    .join("\n\n");
  return {
    subject,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:32px;color:#0b1f3a"><p style="color:#0b5c4c;font-size:14px">MedBridge India</p><h1 style="font-size:24px;font-weight:500">${escape(subject)}</h1><p>${escape(greeting)}</p>${paragraphs.map((p) => `<p style="line-height:1.7">${escape(p)}</p>`).join("")}<table role="presentation" style="width:100%;border-collapse:collapse;margin:24px 0">${details.map(([label, value]) => `<tr><td style="padding:8px 12px 8px 0;vertical-align:top;color:#64748b">${escape(label)}</td><td style="padding:8px 0;line-height:1.6">${escape(value)}</td></tr>`).join("")}</table><a style="display:inline-block;padding:12px 20px;background:#0b5c4c;border-radius:24px;color:white;text-decoration:none" href="${escape(url)}">${escape(action)}</a><p style="color:#64748b;font-size:12px;margin-top:28px">${escape(footer)}</p></div>`,
  };
}

export function consultationEmail(
  c: MailAppointment,
  event: string,
  url: string,
  recipient: MailRecipient,
) {
  const role = recipient.role;
  const patient = clean(c.patient?.full_name) || "the patient";
  const doctor = clean(c.doctor?.full_name) || "the assigned specialist";
  const written = c.consult_type === "written_second_opinion";
  const kind = written ? "written second-opinion review" : "video consultation";
  const timezone =
    recipient.timezone ||
    (role === "patient" ? c.patient_timezone || c.timezone : c.timezone);
  const when = appointmentTime(c.starts_at, timezone || "Asia/Kolkata");
  const preferred =
    !when && event === "requested"
      ? appointmentTime(c.preferred_slot, timezone || "Asia/Kolkata")
      : "";
  const names =
    role === "patient"
      ? doctor
      : role === "doctor"
        ? patient
        : patient + " · " + doctor;
  let subject = "Consultation update — " + names;
  let message = "Open the appointment to see the latest status and next steps.";
  let action =
    role === "patient" ? "Open your appointment" : "Manage appointment";
  const paragraphs: string[] = [];
  if (event === "requested") {
    subject =
      (role === "patient"
        ? "Consultation request received — "
        : "New consultation request — ") + names;
    message =
      role === "patient"
        ? `We received your ${kind} request with ${doctor}. ${written ? "The specialist or hospital team will review your records and confirm the scope, fee and delivery date." : "Your specialist or hospital team will review your request and offer a suitable time."}`
        : role === "doctor"
          ? `${patient} has requested a ${kind} with you. ${written ? "Review the submitted records and questions, then confirm the review scope, fee and delivery date with the patient." : "Review the patient's request and offer a suitable appointment time in your specialist workspace."}`
          : `${patient} has requested a ${kind} with ${doctor}. ${written ? "Coordinate the review scope, fee and delivery date with the specialist and patient." : "Coordinate a suitable time with the specialist and patient in your hospital workspace."}`;
    action =
      role === "patient" ? "View your request" : "Review consultation request";
  } else if (event === "scheduled") {
    const pending =
      c.workflow_state === "awaiting_payment" && c.payment_status !== "paid";
    subject =
      (role === "patient"
        ? pending
          ? "Review your consultation time — "
          : "Your consultation time was updated — "
        : "Consultation time updated — ") + names;
    message =
      role === "patient"
        ? pending
          ? `${doctor}'s care team has offered a time for your consultation. Review the appointment and complete payment before the payment window ends.`
          : `Your consultation with ${doctor} has been rescheduled. Review the updated time before joining.`
        : `${role === "doctor" ? "Your consultation with " + patient : "The consultation for " + patient + " with " + doctor} has an updated time. ${pending ? "The patient must review the appointment and complete payment before it is confirmed. No payment action is required from you." : "Payment has already been received. Review the updated schedule in your workspace."}`;
    action = role === "patient" && pending ? "Review time & payment" : action;
    if (pending && c.payment_due_at) {
      const due = appointmentTime(c.payment_due_at, timezone || "Asia/Kolkata");
      if (due)
        paragraphs.push(
          (role === "patient"
            ? "Your payment deadline: "
            : "Patient payment deadline: ") + due,
        );
    }
  } else if (event === "confirmed" || event.startsWith("reminder")) {
    const reminder = event.startsWith("reminder");
    subject =
      (reminder ? "Consultation reminder — " : "Consultation confirmed — ") +
      names;
    message =
      role === "patient"
        ? `Your consultation with ${doctor} is confirmed and payment has been received. Open your appointment to join the private consultation room.`
        : role === "doctor"
          ? `Your consultation with ${patient} is confirmed and the patient's payment has been received. Open your specialist workspace to prepare for and host the consultation.`
          : `${patient}'s consultation with ${doctor} is confirmed and payment has been received. Open your hospital workspace to coordinate the appointment.`;
    paragraphs.push(
      "The private consultation room opens 15 minutes before the scheduled appointment. Sign in with the account that received this email.",
    );
    action =
      role === "hospital" ? "View hospital appointment" : "Open consultation";
  } else if (event === "cancelled") {
    subject = "Consultation cancelled — " + names;
    const cancelledService = written
      ? "This written-review request is no longer active."
      : "No meeting will take place for this request.";
    message =
      role === "patient"
        ? `Your ${kind} with ${doctor} has been cancelled. ${cancelledService} If a payment was captured, check its refund status in your appointment.`
        : `${role === "doctor" ? "Your " + kind + " with " + patient : "The " + kind + " for " + patient + " with " + doctor} has been cancelled. ${cancelledService} Any captured payment and refund status can be reviewed in the appointment.`;
    action = "View cancelled appointment";
  } else if (event === "completed") {
    const hasSummary = !!c.doctor_summary_notes?.trim();
    subject =
      (written
        ? "Written second-opinion review completed — "
        : "Consultation completed — ") + names;
    message =
      role === "patient"
        ? `Your ${kind} with ${doctor} is complete. ${hasSummary ? (written ? "Your specialist's written review is available in your private appointment workspace." : "Your specialist's consultation summary is available in your private appointment workspace.") : "Open your appointment for the latest follow-up information."}`
        : role === "doctor"
          ? `Your ${kind} with ${patient} is complete. ${hasSummary ? "Review the saved " + (written ? "written opinion" : "consultation summary") + " and follow-up details in your specialist workspace." : "Open the completed appointment for the latest follow-up information."}`
          : `${patient}'s ${kind} with ${doctor} is complete. Review the appointment and coordinate any agreed follow-up in your hospital workspace.`;
    action =
      role === "patient" && hasSummary
        ? written
          ? "View your written opinion"
          : "View your consultation summary"
        : "View completed appointment";
  }
  const details: [string, string][] = [
    ["Service", written ? "Written second opinion" : "Video consultation"],
    ["Patient", patient],
    ["Specialist", doctor],
  ];
  if (c.hospital?.name) details.push(["Hospital", clean(c.hospital.name)]);
  if (c.case?.case_number)
    details.push(["Case reference", clean(c.case.case_number)]);
  if (when)
    details.push([
      event === "cancelled" ? "Previously scheduled time" : "Appointment time",
      when,
    ]);
  else if (preferred)
    details.push([
      role === "patient"
        ? "Your preferred time (not confirmed)"
        : "Patient's preferred time (not confirmed)",
      preferred,
    ]);
  else if (!written)
    details.push([
      "Appointment time",
      event === "cancelled"
        ? "No time was confirmed before cancellation."
        : event === "completed"
          ? "See the appointment record."
          : "Not yet confirmed",
    ]);
  return renderEmail(
    subject,
    `Hello ${clean(recipient.name) || "there"},`,
    [message, ...paragraphs],
    details,
    url,
    action,
  );
}

export function specialistInvitationEmail(name: string, url: string) {
  const doctor = clean(name) || "Doctor";
  return renderEmail(
    "Your MedBridge specialist workspace — " + doctor,
    `Hello ${doctor},`,
    [
      "You have been invited to access your MedBridge specialist workspace. Use this private, single-use link to set your password and manage your consultation requests, appointments and patient reviews.",
    ],
    [["Specialist profile", doctor]],
    url,
    "Activate your specialist workspace",
    "This invitation is for the specialist account receiving this email. If you did not expect it, contact your hospital or MedBridge care team.",
  );
}
