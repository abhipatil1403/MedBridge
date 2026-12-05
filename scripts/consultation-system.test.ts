import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac } from "node:crypto";
import {
  validStart,
  verifyHmac,
  moneyInr,
  utcCalendar,
} from "../src/lib/consultation-policy";
import {
  mayReadConsultation,
  mayManageConsultation,
  mayJoinConsultation,
  roomWindow,
} from "../src/lib/consultation-client-policy";
import { loginDestination } from "../src/lib/auth-navigation";
const c = {
  id: "consult",
  patient_id: "patient",
  doctor_id: "doc",
  hospital_id: "hospital",
  starts_at: "2030-01-01T12:00:00Z",
  duration_minutes: 30,
  consult_type: "video_consult",
  status: "confirmed",
  payment_status: "paid",
  schedule_version: 3,
};
test("consultation ownership separates assigned doctor, hospital and patient from unrelated staff", () => {
  assert.equal(mayReadConsultation({ id: "other", role: "patient" }, c), false);
  assert.equal(
    mayManageConsultation(
      { id: "docaccount", role: "doctor", affiliated_doctor_id: "other" },
      c,
    ),
    false,
  );
  assert.equal(
    mayManageConsultation(
      { id: "docaccount", role: "doctor", affiliated_doctor_id: "doc" },
      c,
    ),
    true,
  );
  assert.equal(
    mayManageConsultation(
      {
        id: "provider",
        role: "provider_owner",
        affiliated_hospital_id: "hospital",
      },
      c,
    ),
    true,
  );
  assert.equal(
    mayManageConsultation({ id: "patient", role: "patient" }, c),
    false,
  );
  assert.equal(
    mayJoinConsultation({ id: "patient", role: "patient" }, c),
    true,
  );
  assert.equal(
    mayJoinConsultation({ id: "ops", role: "coordinator" }, c),
    false,
  );
});
test("meeting admission requires paid confirmed appointments inside their actual time window", () => {
  const start = Date.parse(c.starts_at);
  assert.equal(roomWindow(c, start - 14 * 60_000).open, true);
  assert.equal(roomWindow(c, start - 16 * 60_000).open, false);
  assert.equal(
    roomWindow({ ...c, payment_status: "unpaid" }, start).open,
    false,
  );
  assert.equal(roomWindow({ ...c, status: "cancelled" }, start).open, false);
  assert.equal(
    roomWindow({ ...c, room_ended_at: c.starts_at }, start).open,
    false,
  );
  assert.equal(roomWindow(c, start + 91 * 60_000).open, false);
});
test("appointment times require explicit offsets and plausible future dates", () => {
  const now = Date.parse("2030-01-01T00:00:00Z");
  assert.equal(
    validStart("2030-01-01T18:00:00+05:30", now),
    "2030-01-01T12:30:00.000Z",
  );
  assert.throws(() => validStart("2030-01-01T18:00", now));
  assert.throws(() => validStart("2029-12-31T12:00:00Z", now));
});
test("payment signatures bind both server order and payment id, not browser amounts", () => {
  const secret = "synthetic-test-secret",
    signature = createHmac("sha256", secret)
      .update("order_test|pay_test")
      .digest("hex");
  assert.equal(verifyHmac("order_test|pay_test", signature, secret), true);
  assert.equal(verifyHmac("order_other|pay_test", signature, secret), false);
  assert.equal(verifyHmac("order_test|pay_test", "malformed", secret), false);
  assert.equal(moneyInr(45, 93.25), 419625);
  assert.throws(() => moneyInr(-1, 93));
  assert.throws(() => moneyInr(45, NaN));
});
test("calendar invites use UTC and do not include medical questions or bearer tokens", () => {
  const calendar = utcCalendar(
    { ...c, patient_questions: "Private report" },
    "https://example.test",
  );
  assert.match(calendar, /DTSTART:20300101T120000Z/);
  assert.match(calendar, /DTEND:20300101T123000Z/);
  assert.match(calendar, /TRIGGER:-PT10M/);
  assert.doesNotMatch(calendar, /Private report|token/);
  assert.equal(
    loginDestination("doctor", "/consultations/consult/room"),
    "/consultations/consult/room",
  );
  assert.equal(
    loginDestination("patient", "//evil.test/consultations"),
    "/patient/cases",
  );
});
test("LiveKit room tokens bind identity and schedule version, patients enter without publishing privileges", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test";
  const old = Object.fromEntries(
    ["LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"].map((k) => [
      k,
      process.env[k],
    ]),
  );
  Object.assign(process.env, {
    LIVEKIT_URL: "wss://test.invalid",
    LIVEKIT_API_KEY: "synthetic-key",
    LIVEKIT_API_SECRET: "synthetic-secret-long-enough-for-test",
  });
  try {
    const { roomToken } = await import("../src/lib/livekit");
    const { TokenVerifier } = await import("livekit-server-sdk");
    const verifier = new TokenVerifier(
      process.env.LIVEKIT_API_KEY!,
      process.env.LIVEKIT_API_SECRET!,
    );
    const patient = await roomToken(
      { id: "patient", full_name: "Synthetic Patient", role: "patient" },
      c,
    );
    const claims = await verifier.verify(patient.token);
    assert.equal(claims.sub, "patient");
    assert.equal(claims.video?.room, "consultation-consult-3");
    assert.equal(claims.video?.canPublish, false);
    assert.equal(claims.video?.canSubscribe, false);
    assert.equal(claims.video?.roomAdmin, undefined);
    const host = await roomToken(
      {
        id: "host",
        full_name: "Synthetic Specialist",
        role: "doctor",
        affiliated_doctor_id: "doc",
      },
      c,
    );
    assert.equal((await verifier.verify(host.token)).video?.canPublish, true);
  } finally {
    for (const [k, v] of Object.entries(old))
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
  }
});
test("checkout validates captured remote payment and rejects mismatched amounts", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test";
  const { supabaseAdmin: db } = await import("../src/lib/supabase/admin");
  const { captureAndSave } = await import("../src/lib/razorpay");
  const oldFetch = globalThis.fetch,
    oldRpc = db.rpc;
  const oldKey = process.env.RAZORPAY_KEY_ID,
    oldSecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_ID = "rzp_test_synthetic";
  process.env.RAZORPAY_KEY_SECRET = "test-secret";
  let calls = 0;
  let rpc = 0;
  try {
    db.rpc = (async () => {
      rpc++;
      return { data: { status: "captured" }, error: null };
    }) as any;
    globalThis.fetch = (async () => {
      calls++;
      return new Response(
        JSON.stringify({
          id: "pay_test",
          order_id: "order_test",
          amount: 1000,
          currency: "INR",
          status: "captured",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as any;
    await assert.rejects(
      () =>
        captureAndSave(
          { order_id: "order_test", amount: 9000, currency: "INR" },
          "pay_test",
        ),
      /do not match/,
    );
    assert.equal(rpc, 0);
    assert.equal(
      (
        await captureAndSave(
          { order_id: "order_test", amount: 1000, currency: "INR" },
          "pay_test",
        )
      ).status,
      "captured",
    );
    assert.equal(rpc, 1);
    assert.equal(calls, 2);
  } finally {
    db.rpc = oldRpc;
    globalThis.fetch = oldFetch;
    if (oldKey) process.env.RAZORPAY_KEY_ID = oldKey;
    else delete process.env.RAZORPAY_KEY_ID;
    if (oldSecret) process.env.RAZORPAY_KEY_SECRET = oldSecret;
    else delete process.env.RAZORPAY_KEY_SECRET;
  }
});

test("calendar and email origins tolerate invalid or host-only deployment configuration", async () => {
  const { consultationOrigin } = await import("../src/lib/consultation-policy");
  assert.equal(
    consultationOrigin("medbridge-five-eta.vercel.app"),
    "https://medbridge-five-eta.vercel.app",
  );
  assert.equal(
    consultationOrigin("not-a-valid-url", "production.example.com"),
    "https://production.example.com",
  );
  assert.equal(
    consultationOrigin(
      "https://user:password@example.com",
      "production.example.com",
    ),
    "https://production.example.com",
  );
  assert.equal(
    consultationOrigin("http://localhost:3000", "production.example.com"),
    "https://production.example.com",
  );
  assert.equal(
    consultationOrigin("https://care.example.com/appointments"),
    "https://care.example.com",
  );
});
