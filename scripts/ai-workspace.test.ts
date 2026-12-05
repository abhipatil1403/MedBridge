import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import {
  measurementChanges,
  validateLabValues,
} from "../src/lib/recovery-policy";
import { loginDestination } from "../src/lib/auth-navigation";
let db: any,
  originalFrom: any,
  originalRpc: any,
  ownCase: any,
  ownSession: any,
  hydrateAiCards: any,
  execute: any,
  audit: any,
  boundary: any,
  redact: any;
const actorA = "11111111-1111-4111-8111-111111111111",
  actorB = "22222222-2222-4222-8222-222222222222",
  caseB = "33333333-3333-4333-8333-333333333333",
  sessionA = "44444444-4444-4444-8444-444444444444";
before(async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://test.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= "unit-test";
  process.env.GROQ_API_KEY ||= "unit-test";
  db = (await import("../src/lib/supabase/admin")).supabaseAdmin;
  originalFrom = db.from;
  originalRpc = db.rpc;
  ({ ownCase, ownSession, hydrateAiCards } = await import(
    "../src/lib/ai-workspace"
  ));
  const engine = await import("../src/lib/ai-engine");
  execute = engine.executeAiTool;
  audit = engine.auditPatientQuotes;
  boundary = engine.escalationBoundary;
  redact = engine.redactAgentText;
});
after(() => {
  db.from = originalFrom;
  db.rpc = originalRpc;
});
test("all real account roles can return to the AI workspace without accepting external redirects", () => {
  for (const role of [
    "patient",
    "coordinator",
    "provider_owner",
    "compliance_reviewer",
    "local_partner",
    "admin",
  ])
    assert.equal(
      loginDestination(role, "/ai?session=owned"),
      "/ai?session=owned",
    );
  assert.equal(loginDestination("patient", "//evil.test/ai"), "/patient/cases");
  assert.equal(loginDestination("unknown", "/ai"), "/profile");
});
test("private case and conversation lookups always bind to the authenticated owner", async () => {
  const calls: any[] = [];
  db.from = (table: string) => {
    const filters: any[] = [];
    calls.push({ table, filters });
    const q: any = {
      select: () => q,
      eq: (k: string, v: any) => {
        filters.push([k, v]);
        return q;
      },
      maybeSingle: async () => ({ data: null, error: null }),
    };
    return q;
  };
  await assert.rejects(() => ownCase(actorA, caseB), { status: 404 });
  await assert.rejects(() => ownSession(actorA, sessionA), { status: 404 });
  assert.deepEqual(calls[0].filters, [
    ["id", caseB],
    ["patient_id", actorA],
  ]);
  assert.deepEqual(calls[1].filters, [
    ["id", sessionA],
    ["user_id", actorA],
  ]);
});
test("tool arguments cannot switch a patient's identity or read another case", async () => {
  const filters: any[] = [];
  db.from = () => {
    const q: any = {
      select: () => q,
      eq: (k: string, v: any) => {
        filters.push([k, v]);
        return q;
      },
      maybeSingle: async () => ({ data: null, error: null }),
    };
    return q;
  };
  await assert.rejects(
    () =>
      execute(
        "review_my_case",
        { patient_id: actorB, caseId: caseB },
        {
          actor: { id: actorA, role: "patient" },
          sessionId: sessionA,
          caseId: caseB,
          message: "Review my case",
          currency: "USD",
        },
      ),
    { status: 404 },
  );
  assert.ok(filters.some((f) => f[0] === "patient_id" && f[1] === actorA));
});
test("a model cannot silently create a case without an explicit patient request", async () => {
  db.rpc = () => {
    throw Error("Unexpected mutation");
  };
  const result = await execute(
    "create_care_case",
    { summary: "Invented diagnosis" },
    {
      actor: { id: actorA, role: "patient" },
      sessionId: sessionA,
      message: "Tell me about hospitals",
      currency: "USD",
    },
  );
  assert.equal(result.cards[0].type, "create_case");
  await assert.rejects(
    () =>
      execute(
        "create_care_case",
        {},
        {
          actor: { id: actorA, role: "provider_owner" },
          sessionId: sessionA,
          message: "Start a case",
          currency: "USD",
        },
      ),
    /role's case tools/,
  );
});
test("quote comparison never invents an adjusted total for unpriced exclusions", () => {
  const rows = audit([
    {
      id: "q",
      hospital: { name: "Hospital" },
      total_amount_usd: 5000,
      status: "sent",
      is_verified: true,
      exclusions: ["Imported implant", "Extra ICU days"],
    },
  ]);
  assert.equal(rows[0].adjustedTotalUsd, null);
  assert.equal(rows[0].unpricedExclusions.length, 2);
  assert.equal(rows[0].canAccept, true);
  assert.equal(
    audit([
      {
        id: "q",
        total_amount_usd: 5000,
        status: "draft",
        is_verified: false,
        exclusions: [],
      },
    ])[0].canAccept,
    false,
  );
});
test("clinical requests and explicit human requests trigger a real handoff boundary", () => {
  assert.equal(boundary("Can you diagnose me?"), "clinical");
  assert.equal(boundary("I cannot breathe"), "emergency");
  assert.equal(boundary("Connect me with a human"), "human");
  assert.equal(boundary("Find knee specialists in Delhi"), null);
  assert.doesNotMatch(
    redact(
      "Test Patient email a@example.com, +919876543210, MRN: ABC123",
      "Test Patient",
    ),
    /Test Patient|a@example|9876543210|ABC123/,
  );
});
test("measurement changes require matching units and remain review flags", () => {
  const old = [{ metric: "Haemoglobin", value: 10, unit: "g/dL" }];
  assert.deepEqual(
    measurementChanges(old, [
      { metric: "Haemoglobin", value: 12.5, unit: "g/dL" },
    ]),
    ["Haemoglobin: 10 → 12.5 g/dL (+25%)."],
  );
  assert.deepEqual(
    measurementChanges(old, [
      { metric: "Haemoglobin", value: 120, unit: "g/L" },
    ]),
    [],
  );
  assert.deepEqual(
    measurementChanges(
      [{ metric: "A", value: 0, unit: "u" }],
      [{ metric: "A", value: 5, unit: "u" }],
    ),
    [],
  );
  assert.throws(
    () => validateLabValues([{ metric: "A", value: Infinity, unit: "u" }]),
    /numeric/,
  );
});

test("temporary model limits fall back without retrying cancelled requests", async () => {
  const { aiModel } = await import("../src/lib/ai-engine");
  const original = aiModel.client;
  const calls: string[] = [];
  try {
    aiModel.client = (() => ({
      chat: {
        completions: {
          create: async (body: any) => {
            calls.push(body.model);
            if (body.model === "openai/gpt-oss-20b")
              throw Object.assign(Error("Limited"), { status: 429 });
            return { choices: [] };
          },
        },
      },
    })) as any;
    await aiModel.complete({
      model: "openai/gpt-oss-20b",
      messages: [{ role: "user", content: "Synthetic test" }],
    });
    assert.deepEqual(calls, ["openai/gpt-oss-20b", "openai/gpt-oss-120b"]);
    calls.length = 0;
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(() =>
      aiModel.complete(
        { model: "openai/gpt-oss-20b", messages: [] },
        controller.signal,
      ),
    );
    assert.equal(calls.length, 1);
  } finally {
    aiModel.client = original;
  }
});

test("browser history migration ignores guest and other-account storage", async () => {
  const { importBrowserChats } = await import(
      "../src/lib/import-browser-chats"
    ),
    oldFetch = globalThis.fetch,
    oldStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const saved = JSON.stringify([
    {
      id: "old-chat",
      title: "Synthetic old chat",
      updatedAt: new Date().toISOString(),
      messages: [{ role: "user", content: "My earlier synthetic question" }],
    },
  ]);
  const values: Record<string, any> = {
    [`medbridge_conversations_v1:${actorA}:general`]: saved,
    [`medbridge_conversations_v1:${actorB}:general`]: saved,
    "medbridge_conversations_v1:guest:general": saved,
  };
  const requests: any[] = [];
  values.getItem = (key: string) => values[key] || null;
  values.setItem = (key: string, value: string) => {
    values[key] = value;
  };
  try {
    Object.defineProperty(globalThis, "localStorage", {
      value: values,
      configurable: true,
    });
    globalThis.fetch = (async (_url: any, init: any) => {
      requests.push(JSON.parse(init.body));
      return new Response("{}", { status: 200 });
    }) as any;
    await importBrowserChats(actorA);
    await importBrowserChats(actorA);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].accountId, actorA);
    assert.ok(
      requests[0].key.startsWith(`medbridge_conversations_v1:${actorA}:`),
    );
  } finally {
    globalThis.fetch = oldFetch;
    if (oldStorage)
      Object.defineProperty(globalThis, "localStorage", oldStorage);
    else delete (globalThis as any).localStorage;
  }
});

test("saved action cards re-check current status within the patient's ownership boundary", async () => {
  const calls: any[] = [];
  db.from = (table: string) => {
    const filters: any[] = [];
    calls.push({ table, filters });
    const q: any = {
      select: () => q,
      eq: (key: string, value: any) => {
        filters.push([key, value]);
        return q;
      },
      in: (key: string, value: any) => {
        filters.push([key, value]);
        return q;
      },
      then: (resolve: any) =>
        resolve({
          error: null,
          data:
            table === "quotes"
              ? [{ id: caseB, status: "accepted", is_verified: true }]
              : [{ id: sessionA, status: "resolved" }],
        }),
    };
    return q;
  };
  const saved = [
    {
      content: "Original conversation",
      cards: [
        { type: "quote", id: caseB, canAccept: true },
        { type: "handoff", id: sessionA, status: "pending" },
        { type: "quote", id: actorB, canAccept: true },
      ],
    },
  ];
  const [current] = await hydrateAiCards(actorA, saved);
  assert.equal(current.content, saved[0].content);
  assert.equal(current.cards[0].canAccept, false);
  assert.equal(current.cards[0].status, "accepted");
  assert.equal(current.cards[1].status, "resolved");
  assert.equal(current.cards[2].canAccept, false);
  assert.equal(current.cards[2].status, "unavailable");
  assert.ok(
    calls
      .find((c) => c.table === "quotes")
      .filters.some(([k, v]: any[]) => k === "case.patient_id" && v === actorA),
  );
  assert.ok(
    calls
      .find((c) => c.table === "escalations")
      .filters.some(([k, v]: any[]) => k === "patient_id" && v === actorA),
  );
});

test("cached offline currency rates retain their fallback label", async () => {
  const { GET } = await import("../src/app/api/fx-rates/route");
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = (async () => {
      calls++;
      return new Response("Unavailable", { status: 503 });
    }) as any;
    const initial = await (await GET()).json();
    const cached = await (await GET()).json();
    assert.equal(initial.source, "fallback_offline");
    assert.equal(cached.source, "fallback_offline");
    assert.deepEqual(cached.rates, initial.rates);
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = original;
  }
});
