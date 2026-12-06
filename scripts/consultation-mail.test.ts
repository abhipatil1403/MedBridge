import assert from "node:assert/strict";
import { test } from "node:test";
import nodemailer from "nodemailer";
import {
  consultationEmail,
  consultationMailRecipient,
  currentConsultationMail,
  specialistInvitationEmail,
  type MailAppointment,
  type MailProfile,
  type MailRecipient,
} from "../src/lib/consultation-email-content";

const c: MailAppointment = {
  id: "appointment",
  patient_id: "patient",
  doctor_id: "specialist",
  hospital_id: "hospital",
  consult_type: "video_consult",
  status: "requested",
  workflow_state: "requested",
  payment_status: "unpaid",
  schedule_version: 1,
  patient_timezone: "Europe/London",
  timezone: "Asia/Kolkata",
  patient: { full_name: "Synthetic Patient" },
  doctor: { full_name: "Dr. Synthetic Specialist" },
  hospital: { name: "Synthetic Hospital" },
  case: { case_number: "MB-TEST-001" },
};

test("each email recipient receives the appointment in their own saved timezone",()=>{
  const profile:MailProfile={id:"staff",role:"doctor",full_name:"Synthetic Specialist",is_active:true,affiliated_doctor_id:"specialist",timezone:"America/New_York"};
  const recipient=consultationMailRecipient(c,profile);
  assert.equal(recipient?.timezone,"America/New_York");
  const email=consultationEmail({...c,starts_at:"2026-12-06T13:00:00Z",status:"confirmed",payment_status:"paid"},"confirmed","https://example.invalid/appointment",recipient!);
  assert.match(email.text,/8:00\s*AM/);
  assert.match(email.text,/America\/New_York/);
});
const url = "https://example.test/consultations/appointment";
const patient: MailRecipient = { role: "patient", name: "Synthetic Patient" };
const specialist: MailRecipient = {
  role: "doctor",
  name: "Dr. Synthetic Specialist",
};
const hospital: MailRecipient = { role: "hospital", name: "Synthetic Manager" };
const profiles: MailProfile[] = [
  { id: "patient", role: "patient", full_name: patient.name, is_active: true },
  {
    id: "doctor-account",
    role: "doctor",
    full_name: specialist.name,
    is_active: true,
    affiliated_doctor_id: "specialist",
  },
  {
    id: "hospital-account",
    role: "provider_owner",
    full_name: hospital.name,
    is_active: true,
    affiliated_hospital_id: "hospital",
  },
];

test("request emails address each actual participant and give the specialist scheduling responsibility", () => {
  const p = consultationEmail(c, "requested", url, patient);
  const d = consultationEmail(c, "requested", url, specialist);
  const h = consultationEmail(c, "requested", url, hospital);
  assert.match(p.text, /Hello Synthetic Patient/);
  assert.match(
    p.text,
    /Your specialist or hospital team will review your request/,
  );
  assert.match(d.text, /Hello Dr\. Synthetic Specialist/);
  assert.match(
    d.text,
    /Synthetic Patient has requested a video consultation with you/,
  );
  assert.match(
    d.text,
    /offer a suitable appointment time in your specialist workspace/,
  );
  assert.match(h.text, /Hello Synthetic Manager/);
  assert.match(h.text, /Coordinate a suitable time.*hospital workspace/);
  for (const mail of [p, d, h]) {
    assert.match(mail.text, /Synthetic Hospital/);
    assert.match(mail.text, /Case reference: MB-TEST-001/);
    assert.match(
      mail.html,
      /href="https:\/\/example.test\/consultations\/appointment"/,
    );
  }
  assert.doesNotMatch(
    d.text + h.text,
    /Your specialist|Your provider has offered/,
  );
  assert.equal(new Set([p.subject, d.subject, h.subject]).size, 3);
});

test("only the patient receives checkout instructions, and recipient timezone is used", () => {
  const offered = {
    ...c,
    starts_at: "2030-01-01T12:00:00Z",
    workflow_state: "awaiting_payment",
    payment_due_at: "2030-01-01T11:00:00Z",
  };
  const p = consultationEmail(offered, "scheduled", url, patient);
  const d = consultationEmail(offered, "scheduled", url, specialist);
  const h = consultationEmail(offered, "scheduled", url, hospital);
  assert.match(p.text, /Review the appointment and complete payment/);
  assert.match(p.text, /Europe\/London/);
  assert.match(p.text, /Your payment deadline/);
  for (const mail of [d, h]) {
    assert.match(mail.text, /No payment action is required from you/);
    assert.match(mail.text, /Asia\/Kolkata/);
    assert.doesNotMatch(
      mail.text,
      /Review time & payment|Review the appointment and complete payment/,
    );
  }
  const paid = consultationEmail(
    { ...offered, payment_status: "paid", workflow_state: "scheduled" },
    "scheduled",
    url,
    patient,
  );
  assert.match(paid.text, /rescheduled/);
  assert.doesNotMatch(paid.text, /complete payment|payment deadline/);
});

test("confirmations and every reminder distinguish attending, hosting and hospital coordination", () => {
  for (const event of [
    "confirmed",
    "reminder_24h",
    "reminder_1h",
    "reminder_10m",
  ]) {
    const paid = {
      ...c,
      starts_at: "2030-01-01T12:00:00Z",
      status: "confirmed",
      payment_status: "paid",
      workflow_state: "scheduled",
    };
    const p = consultationEmail(paid, event, url, patient);
    const d = consultationEmail(paid, event, url, specialist);
    const h = consultationEmail(paid, event, url, hospital);
    assert.match(p.text, /Your consultation with Dr\. Synthetic Specialist/);
    assert.match(d.text, /Your consultation with Synthetic Patient/);
    assert.match(d.text, /host the consultation/);
    assert.match(h.text, /hospital workspace to coordinate/);
    assert.doesNotMatch(d.text + h.text, /Your specialist/);
  }
});

test("cancelled requests never promise a time and completed messages do not expose clinical notes", () => {
  for (const role of [patient, specialist, hospital]) {
    const cancelled = consultationEmail(
      { ...c, status: "cancelled", workflow_state: "cancelled" },
      "cancelled",
      url,
      role,
    );
    assert.match(cancelled.text, /cancelled/);
    assert.doesNotMatch(
      cancelled.text,
      /will confirm|Not yet confirmed|complete payment/,
    );
    const completed = consultationEmail(
      {
        ...c,
        status: "completed",
        workflow_state: "completed",
        doctor_summary_notes: "PRIVATE CLINICAL NOTE",
      },
      "completed",
      url,
      role,
    );
    assert.doesNotMatch(
      completed.text + completed.html,
      /PRIVATE CLINICAL NOTE/,
    );
  }
  const noSummary = consultationEmail(
    { ...c, status: "completed" },
    "completed",
    url,
    patient,
  );
  assert.doesNotMatch(noSummary.text, /summary is available/);
});

test("written reviews have their own next steps without meeting or scheduling promises", () => {
  const written = { ...c, consult_type: "written_second_opinion" };
  const request = consultationEmail(written, "requested", url, specialist);
  assert.match(request.text, /confirm the review scope, fee and delivery date/);
  assert.doesNotMatch(
    request.text,
    /offer a suitable appointment time|Appointment time:/,
  );
  const completed = consultationEmail(
    { ...written, status: "completed", doctor_summary_notes: "PRIVATE" },
    "completed",
    url,
    patient,
  );
  assert.match(completed.text, /View your written opinion/);
  assert.doesNotMatch(completed.text, /PRIVATE/);
  const cancelled = consultationEmail(
    { ...written, status: "cancelled" },
    "cancelled",
    url,
    specialist,
  );
  assert.doesNotMatch(cancelled.text, /meeting|confirm a suitable time/);
});

test("delivery excludes inactive, unrelated or reassigned accounts even if they have an old queue entry", () => {
  assert.deepEqual(
    profiles.map((p) => consultationMailRecipient(c, p)?.role),
    ["patient", "doctor", "hospital"],
  );
  for (const profile of profiles)
    assert.equal(
      consultationMailRecipient(c, { ...profile, is_active: false }),
      null,
    );
  assert.equal(
    consultationMailRecipient(c, {
      ...profiles[1],
      affiliated_doctor_id: "another-specialist",
    }),
    null,
  );
  assert.equal(
    consultationMailRecipient(c, {
      ...profiles[2],
      affiliated_hospital_id: "another-hospital",
    }),
    null,
  );
  assert.equal(
    consultationMailRecipient(c, { ...profiles[1], role: "admin" }),
    null,
  );
  assert.equal(consultationMailRecipient(c, null), null);
});

test("obsolete queued lifecycle emails and reminders are suppressed after cancellation or completion", () => {
  const now = Date.parse("2030-01-01T11:55:00Z");
  const paid = {
    ...c,
    starts_at: "2030-01-01T12:00:00Z",
    status: "confirmed",
    payment_status: "paid",
    workflow_state: "scheduled",
  };
  const job = (event: string, schedule_version = 1) => ({
    event,
    schedule_version,
    due_at: "2030-01-01T11:50:00Z",
  });
  assert.equal(currentConsultationMail(paid, job("reminder_10m"), now), true);
  assert.equal(currentConsultationMail(paid, job("confirmed", 0), now), false);
  assert.equal(currentConsultationMail(paid, job("requested"), now), false);
  for (const status of ["cancelled", "completed"])
    for (const event of ["requested", "scheduled", "confirmed", "reminder_10m"])
      assert.equal(
        currentConsultationMail(
          { ...paid, status, workflow_state: status },
          job(event),
          now,
        ),
        false,
      );
  assert.equal(
    currentConsultationMail(
      { ...c, status: "cancelled" },
      job("cancelled"),
      now,
    ),
    true,
  );
  assert.equal(
    currentConsultationMail(
      paid,
      { ...job("reminder_10m"), due_at: "2030-01-01T11:00:00Z" },
      now,
    ),
    false,
  );
  assert.equal(
    currentConsultationMail(
      paid,
      job("reminder_10m"),
      Date.parse("2030-01-01T12:01:00Z"),
    ),
    false,
  );
});

test("invitations and personalized HTML escape names and never allow subject-line injection", () => {
  const invitation = specialistInvitationEmail(
    "Dr. Test <script>\r\nBcc: other@test.invalid",
    "https://example.test/invite?token_hash=synthetic&branch=invite",
  );
  assert.doesNotMatch(invitation.subject, /[\r\n]/);
  assert.doesNotMatch(invitation.html, /<script>/);
  assert.match(invitation.html, /&lt;script&gt;/);
  assert.match(invitation.text, /Activate your specialist workspace/);
  const email = consultationEmail(
    { ...c, patient: { full_name: "<img onerror=alert(1)>" } },
    "requested",
    url,
    specialist,
  );
  assert.doesNotMatch(email.html, /<img onerror/);
  assert.match(email.html, /&lt;img/);
});

test("the actual email worker chooses authorized account recipients and skips stale or reassigned jobs without sending", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= "synthetic";
  const { supabaseAdmin: db } = await import("../src/lib/supabase/admin");
  const { processConsultationMail } = await import(
    "../src/lib/consultation-mail"
  );
  const original = {
    from: db.from,
    rpc: db.rpc,
    getUserById: db.auth.admin.getUserById,
    transport: nodemailer.createTransport,
    user: process.env.SMTP_USER,
    password: process.env.SMTP_APP_PASSWORD,
  };
  const jobs = [
    ...profiles,
    { ...profiles[1], id: "reassigned", affiliated_doctor_id: "other" },
  ].map((p, i) => ({
    id: String(i),
    recipient_id: p.id,
    consultation_id: c.id,
    event: "requested",
    schedule_version: 1,
    due_at: new Date().toISOString(),
    attempts: 1,
  }));
  jobs.push({ ...jobs[0], id: "stale", event: "confirmed" });
  const recipients = [
    ...profiles,
    { ...profiles[1], id: "reassigned", affiliated_doctor_id: "other" },
  ];
  const sent: any[] = [],
    updates: any[] = [];
  let closed = false;
  try {
    process.env.SMTP_USER = "synthetic-sender@example.test";
    process.env.SMTP_APP_PASSWORD = "synthetic-password";
    db.rpc = (async () => ({ data: jobs, error: null })) as any;
    db.from = ((table: string) => {
      let id: string, update: any;
      const q: any = {
        select: () => q,
        eq: (_: string, value: string) => {
          id = value;
          return q;
        },
        update: (value: any) => {
          update = value;
          return q;
        },
        maybeSingle: async () => ({
          data:
            table === "teleconsultations"
              ? c
              : recipients.find((p) => p.id === id),
          error: null,
        }),
        then: (resolve: any) => {
          updates.push({ id, ...update });
          return Promise.resolve({ error: null }).then(resolve);
        },
      };
      return q;
    }) as any;
    db.auth.admin.getUserById = (async (id: string) => ({
      data: {
        user: {
          email: id + "@example.test",
          email_confirmed_at: new Date().toISOString(),
        },
      },
      error: null,
    })) as any;
    nodemailer.createTransport = (() => ({
      sendMail: async (mail: any) => {
        sent.push(mail);
        return { messageId: "synthetic" };
      },
      close: () => {
        closed = true;
      },
    })) as any;
    assert.deepEqual(
      await processConsultationMail(),
      {
        configured: true,
        sent: 3,
      },
      JSON.stringify(updates),
    );
    assert.deepEqual(
      sent.map((m) => m.to),
      [
        "patient@example.test",
        "doctor-account@example.test",
        "hospital-account@example.test",
      ],
    );
    assert.match(sent[1].text, /has requested a video consultation with you/);
    assert.match(sent[2].text, /hospital workspace/);
    assert.equal(updates.filter((u) => u.status === "skipped").length, 2);
    assert.equal(closed, true);
  } finally {
    db.from = original.from;
    db.rpc = original.rpc;
    db.auth.admin.getUserById = original.getUserById;
    nodemailer.createTransport = original.transport;
    if (original.user === undefined) delete process.env.SMTP_USER;
    else process.env.SMTP_USER = original.user;
    if (original.password === undefined) delete process.env.SMTP_APP_PASSWORD;
    else process.env.SMTP_APP_PASSWORD = original.password;
  }
});
