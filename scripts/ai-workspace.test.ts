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

test("clinical search matches linked specialist evidence without confusing city names or assuming JCI", async () => {
  const {
    catalogueScore,
    requestedCity,
    requestedAccreditation,
    requestedBudget,
    cityFromRequest,
    benchmarkId,
  } = await import("../src/lib/ai-search");
  assert.ok(
    catalogueScore(
      "Find accredited cardiac hospitals",
      "General Hospital Cardio Thoracic & Vascular Surgeon",
    ) > 0,
  );
  assert.equal(
    catalogueScore("cardiac hospitals Delhi", "Delhi Orthopedic Surgeon"),
    0,
  );
  assert.equal(
    requestedAccreditation("Find accredited cardiac hospitals"),
    "ANY",
  );
  assert.equal(requestedAccreditation("Find JCI cardiac hospitals"), "JCI");
  assert.equal(requestedCity("New York", "Knee replacement treatment"), "");
  assert.equal(cityFromRequest("knee hospitals in Gurugram"), "Gurgaon");
  assert.deepEqual(requestedBudget("cardiac hospitals under $6,000"), {
    amount: 6000,
    currency: "USD",
  });
  assert.deepEqual(requestedBudget("budget 25k AED"), {
    amount: 25000,
    currency: "AED",
  });
  assert.equal(requestedBudget("I am 60 years old"), null);
  assert.equal(benchmarkId("hip replacement costs"), undefined);
  assert.equal(benchmarkId("Compare CABG costs in India, US and UAE"), "cabg");
});
test("hospital lookup uses public linked roster and cannot silently relax an explicit budget", async () => {
  const rows: any = {
    hospitals: [
      {
        id: caseB,
        name: "General Hospital",
        slug: "general",
        city: "Delhi",
        summary: null,
        accreditations: ["NABH"],
      },
    ],
    doctors: [
      {
        primary_hospital_id: caseB,
        specialty: "Cardio Thoracic & Vascular Surgeon",
      },
    ],
    cost_estimates: [],
  };
  db.from = (table: string) => {
    const q: any = {
      select: () => q,
      eq: () => q,
      is: () => q,
      neq: () => q,
      in: () => q,
      order: () => q,
      ilike: () => q,
      contains: () => q,
      limit: () => q,
      then: (resolve: any) => resolve({ data: rows[table] || [], error: null }),
    };
    return q;
  };
  const ctx = {
    actor: { id: actorA, role: "patient" },
    sessionId: sessionA,
    message: "Find accredited cardiac hospitals",
    currency: "USD",
  };
  const found = await execute(
    "search_hospitals",
    { query: "cardiac", accreditation: "JCI", city: "New York" },
    ctx,
  );
  assert.equal(found.cards.length, 1);
  assert.deepEqual(found.cards[0].specialties, [
    "Cardio Thoracic & Vascular Surgeon",
  ]);
  const budget = await execute(
    "search_hospitals",
    { query: "cardiac" },
    { ...ctx, message: "Find accredited cardiac hospitals under $6,000" },
  );
  assert.equal(budget.cards.length, 0);
});
test("case listing works without a selected chat case and always binds the authenticated owner", async () => {
  const filters: any[] = [];
  db.from = () => {
    const q: any = {
      select: () => q,
      eq: (key: string, value: any) => {
        filters.push([key, value]);
        return q;
      },
      order: () => q,
      limit: () => q,
      then: (resolve: any) =>
        resolve({
          data: [
            {
              id: caseB,
              case_number: "MB-TEST",
              stage: "2_qualification",
              target_specialty: "Orthopedics",
            },
          ],
          error: null,
        }),
    };
    return q;
  };
  const result = await execute(
    "list_my_cases",
    { patient_id: actorB },
    {
      actor: { id: actorA, role: "patient" },
      sessionId: sessionA,
      message: "What are my cases",
      currency: "USD",
    },
  );
  assert.equal(result.data.count, 1);
  assert.equal(result.cards[0].case_number, "MB-TEST");
  assert.deepEqual(filters, [["patient_id", actorA]]);
});
test("cost cards include requested countries only and never substitute an unrelated procedure", async () => {
  const ctx = {
    actor: { id: actorA, role: "patient" },
    sessionId: sessionA,
    message: "Compare CABG costs in India, US and UAE",
    currency: "USD",
  };
  const result = await execute(
    "compare_costs",
    { procedure: ctx.message },
    ctx,
  );
  assert.deepEqual(
    result.cards[0].values.map((x: any) => x.name),
    ["India", "United States", "United Arab Emirates"],
  );
  assert.equal(
    (
      await execute(
        "compare_costs",
        { procedure: "hip replacement" },
        { ...ctx, message: "hip replacement costs" },
      )
    ).cards.some((x: any) => x.type === "costs"),
    false,
  );
});
test("invalid tool generations and SDK timeouts use the alternate model", async () => {
  const { aiModel } = await import("../src/lib/ai-engine");
  const { APIConnectionTimeoutError } = await import("groq-sdk");
  const original = aiModel.client;
  try {
    for (const failure of [
      Object.assign(Error("Invalid tool"), {
        status: 400,
        error: { code: "tool_use_failed" },
      }),
      new APIConnectionTimeoutError(),
    ]) {
      const calls: string[] = [];
      aiModel.client = (() => ({
        chat: {
          completions: {
            create: async (body: any) => {
              calls.push(body.model);
              if (calls.length === 1) throw failure;
              return { choices: [] };
            },
          },
        },
      })) as any;
      await aiModel.complete({ model: "openai/gpt-oss-20b", messages: [] });
      assert.deepEqual(calls, ["openai/gpt-oss-20b", "openai/gpt-oss-120b"]);
    }
  } finally {
    aiModel.client = original;
  }
});
test("successful catalogue results survive a model outage without a fabricated answer", async () => {
  const { runAiTurn, aiModel } = await import("../src/lib/ai-engine");
  const original = aiModel.complete;
  db.from = (table: string) => {
    const q: any = {
      select: () => q,
      eq: () => q,
      is: () => q,
      order: () => q,
      limit: () => q,
      maybeSingle: async () => ({
        data: { id: sessionA, case_id: null },
        error: null,
      }),
      then: (resolve: any) =>
        resolve({
          data:
            table === "treatment_directory"
              ? [
                  {
                    id: caseB,
                    name: "Knee replacement",
                    specialty: "Orthopedics",
                    slug: "knee-replacement",
                    description: "Published care option",
                  },
                ]
              : [{ role: "user", content: "Knee replacement treatment" }],
          error: null,
        }),
    };
    return q;
  };
  try {
    aiModel.complete = async () => {
      throw Error("Synthetic outage");
    };
    const result = await runAiTurn(
      {
        actor: { id: actorA, role: "patient" },
        sessionId: sessionA,
        message: "Knee replacement treatment",
        currency: "USD",
      },
      () => {},
    );
    assert.equal(result.cards[0].type, "treatment");
    assert.match(result.content, /available care options/);
  } finally {
    aiModel.complete = original;
  }
});
test("care responses render costs once and retain important handoff answers", async () => {
  const { careAnswer } = await import("../src/lib/ai-answer");
  assert.doesNotMatch(
    careAnswer("## Repeated costs | table |", [{ type: "costs" }]),
    /Repeated|table/,
  );
  assert.equal(
    careAnswer("Your care team has this question", [{ type: "handoff" }]),
    "Your care team has this question",
  );
});

test("read routing keeps hospital comparisons separate from price comparisons", async () => {
  const { readIntent } = await import("../src/lib/ai-search");
  assert.equal(
    readIntent("Compare hospitals for knee replacement"),
    "search_hospitals",
  );
  assert.equal(
    readIntent("Compare CABG costs in India, US and UAE"),
    "compare_costs",
  );
  assert.equal(
    readIntent("What cases does this hospital treat?"),
    "search_hospitals",
  );
  assert.equal(readIntent("What are my cases"), "list_my_cases");
  assert.equal(readIntent("Do not search hospitals"), null);
});
