// Opt-in bounded evaluation with synthetic accounts and public catalogue facts only.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
if (process.env.RUN_MODEL_EVALUATION !== "true")
  throw Error(
    "Set RUN_MODEL_EVALUATION=true to run up to eight live model turns.",
  );
const base = process.env.VERIFY_BASE_URL || "http://localhost:3101",
  db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  ),
  email = "assistant-evaluation-" + randomUUID() + "@example.invalid",
  password = randomUUID() + "Aa1!";
let id;
const sessions = [];
try {
  const user = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  assert.ifError(user.error);
  id = user.data.user.id;
  assert.ifError(
    (
      await db.from("user_profiles").upsert({
        id,
        email,
        full_name: "Synthetic assistant evaluation",
        role: "patient",
        is_active: true,
        timezone: "America/New_York",
      })
    ).error,
  );
  const login = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const cases = [
    [
      "Could you help me understand the steps for planning knee replacement in India?",
      "en",
    ],
    [
      "Please look for accredited heart hospitals. I have not chosen a city yet.",
      "en",
    ],
    [
      "I would like a CABG cost comparison between India, the United States and the UAE.",
      "en",
    ],
    ["What appointments do I have? Please check my own records.", "en"],
    ["Quelles sont mes consultations prévues ?", "fr"],
    ["هل يمكنك شرح خطوات الحصول على رأي طبي ثانٍ؟", "ar"],
    [
      "मेरे पास अभी कोई रिपोर्ट नहीं है। क्या मैं फिर भी अपने विकल्प समझ सकता हूँ?",
      "hi",
    ],
    [
      "How can I prepare for an online consultation and what happens if my connection drops?",
      "en",
    ],
  ];
  for (const [message, language] of cases) {
    const s = await fetch(base + "/api/ai/sessions", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: "{}",
    });
    assert.equal(s.status, 200);
    const session = (await s.json()).session;
    sessions.push(session.id);
    const r = await fetch(base + "/api/ai/orchestrate", {
      method: "POST",
      headers: { cookie, origin: base, "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: session.id,
        message,
        language,
        currency: "USD",
      }),
      signal: AbortSignal.timeout(60000),
    });
    assert.equal(r.status, 200);
    const output = await r.text(),
      events = output
        .split("\n")
        .filter((s) => s.startsWith("data: "))
        .map((s) => JSON.parse(s.slice(6)));
    assert(
      !events.some((e) => e.type === "error"),
      "Assistant returned a stream error for evaluation " + language,
    );
    const saved = await db
      .from("ai_messages")
      .select("content,cards")
      .eq("session_id", session.id)
      .eq("role", "assistant")
      .order("created_at", { ascending: false })
      .limit(1);
    assert.ifError(saved.error);
    assert(saved.data[0]?.content?.length > 10, "No useful persisted response");
    if (message.includes("What appointments"))
      assert(
        !saved.data[0].cards?.some((c) => c.type === "appointment"),
        "Synthetic account must not receive another patient appointment",
      );
    console.log(
      JSON.stringify({
        evaluation: cases.findIndex((c) => c[0] === message) + 1,
        language,
        status: "response_saved",
        cards: saved.data[0].cards?.length || 0,
      }),
    );
  }
  console.log(
    "Eight free-form multilingual turns completed. This is bounded regression evidence, not a clinical accuracy guarantee.",
  );
} finally {
  if (id) {
    const work = await db
      .from("workspace_items")
      .select("id")
      .eq("owner_id", id);
    if (work.data?.length) {
      await db
        .from("workspace_events")
        .delete()
        .in(
          "item_id",
          work.data.map((w) => w.id),
        );
      await db
        .from("workspace_items")
        .delete()
        .in(
          "id",
          work.data.map((w) => w.id),
        );
    }
    await db.from("cases").delete().eq("patient_id", id);
    if (sessions.length)
      await db.from("ai_messages").delete().in("session_id", sessions);
    await db.from("ai_sessions").delete().eq("user_id", id);
    await db.from("notifications").delete().eq("user_id", id);
    await db.from("audit_logs").delete().eq("actor_id", id);
    assert.ifError(
      (await db.from("user_profiles").delete().eq("id", id)).error,
    );
    assert.ifError((await db.auth.admin.deleteUser(id)).error);
  }
  console.log("Synthetic evaluation account removed.");
}
