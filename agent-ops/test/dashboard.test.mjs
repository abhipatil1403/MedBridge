import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
const code = await readFile(
  new URL("../public/app.js", import.meta.url),
  "utf8",
);
const settle = () => new Promise((r) => setTimeout(r, 30));
async function dashboard(options = {}) {
  const dom = new JSDOM(
      '<div id="app"></div><dialog id="dialog"></dialog><div id="toast"></div>',
      { url: "https://agents.example/", runScripts: "outside-only" },
    ),
    w = dom.window,
    calls = [];
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.setInterval = () => 0;
  w.scrollTo = () => {};
  const overview = {
    actor: { id: "admin", name: "Operations Admin" },
    agents: [
      {
        id: "finance",
        name: "Finance watch",
        purpose: "Read-only monitoring",
        enabled: true,
        priority: 95,
        interval_seconds: 900,
      },
    ],
    workers: [],
    settings: {
      paused: false,
      model_tokens_per_day: 30000,
      emails_per_day: 20,
    },
    counts: {
      queued: 0,
      running: 0,
      failed: 0,
      review: 1,
      urgent: 0,
      evidence: 0,
    },
    recent_runs: [],
    usage: [],
    readiness: {
      free_mode: options.freeMode === true,
      model: false,
      email: false,
      gateway: false,
      portal: "https://portal.example",
      app: "https://agents.example",
    },
  };
  w.fetch = async (url, init = {}) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null });
    let data = overview;
    if (url.startsWith("/api/job?")) data = {
      job: { agent_id: "outreach", status: "succeeded", summary: { campaigns: 0, drafted: 0 }, checkpoint: {}, attempts: 1 },
      events: [], outputs: [], outcome: { message: "No active campaigns. Create a campaign and add permitted contacts.", metrics: [["Drafts prepared", 0]], destination: ["outreach", "Open campaigns and contacts"] },
    };
    if (url.startsWith("/api/records")) {
      const type = new URL(url, "https://agents.example").searchParams.get(
        "type",
      );
      const records =
        type === "actions"
          ? [
              {
                id: "a",
                revision: 3,
                title: "<img src=x onerror=alert(1)>",
                agent_id: "finance",
                kind: "portal_notification",
                priority: 80,
                status: "proposed",
                created_at: "2026-12-06T00:00:00Z",
                quality: { pass: true },
                payload: {
                  subject: "Your update",
                  body: "An administrative message for human review.",
                  user_id: "p",
                },
              },
            ]
          : type === "ledger"
            ? [
                {
                  id: "l",
                  reference: "Invoice 1",
                  description: "An agreed service",
                  direction: "payable",
                  amount_minor: 10000,
                  currency: "INR",
                  due_at: "2026-12-06T00:00:00Z",
                  status: "open",
                },
              ]
            : [];
      data = { records, count: records.length, page: 0, page_size: 50 };
    }
    if (url.startsWith("/api/action-recipient"))
      data = {
        review: {
          can_approve: true,
          can_refresh: false,
          message: "Current case and recipient checked.",
        },
        recipient: {
          full_name: "Expected recipient",
          email: "recipient@example.invalid",
          role: "patient",
        },
        ...(options.reviewResponse || {}),
      };
    if (init.method === "POST") data = { saved: true };
    return { ok: true, status: 200, json: async () => data };
  };
  w.eval(code);
  await settle();
  return { dom, w, calls };
}
test("dashboard uses the independent operations shell and exposes its agent and review sections", async () => {
  const { dom, w } = await dashboard();
  assert.match(w.document.body.textContent, /Overview/);
  assert.equal(w.document.querySelectorAll("[data-nav]").length, 14);
  assert.match(w.document.body.textContent, /Worker offline/);
  dom.window.close();
});

test("Quality findings opens its persisted findings collection with the quality agent filter", async () => {
  const { dom, w, calls } = await dashboard();
  try {
    w.document.querySelector('[data-nav="quality"]').click();
    await settle();
    const request=calls.find(c=>c.url.startsWith('/api/records') && new URL(c.url,'https://agents.example').searchParams.get('agent')==='quality');
    assert.ok(request);
    assert.equal(new URL(request.url,'https://agents.example').searchParams.get('type'),'findings');
    assert.match(w.document.querySelector('#main').textContent,/Quality findings/);
  } finally { dom.window.close(); }
});

test("run results explain empty output and navigate to setup while diagnostics stay collapsed", async () => {
  const { dom, w } = await dashboard();
  try {
    await w.eval('handle("job", "example-job")');
    const dialog = w.document.querySelector("#dialog");
    assert.match(dialog.textContent, /No active campaigns/);
    assert.equal(dialog.querySelector("details").open, false);
    assert.match(dialog.textContent, /No new drafts/);
    dialog.querySelector('[data-nav="outreach"]').click();
    await settle();
    assert.equal(dialog.open, false);
    assert.equal(w.location.hash, "#outreach");
  } finally { dom.window.close(); }
});

for (const freeMode of [false, true]) {
  test(`agent Configure opens and saves in ${freeMode ? "free scheduled" : "continuous"} mode`, async () => {
    const { dom, w, calls } = await dashboard({ freeMode });
    try {
      w.document.querySelector('[data-nav="agents"]').click();
      await settle();
      w.document.querySelector('[data-action="configure-agent"]').click();
      await settle();
      assert.equal(w.document.querySelector("#dialog").open, true);
      assert.equal(w.document.querySelector("#dialog-title").textContent, "Finance watch");
      const form = w.document.querySelector("#modal-form");
      assert.equal(Number(form.elements.interval.value), freeMode ? 360 : 15);
      form.elements.priority.value = "80";
      form.elements.enabled.value = "false";
      form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
      await settle();
      assert.deepEqual(calls.find(c => c.url === "/api/agents")?.body, {
        id: "finance", enabled: false, interval_seconds: freeMode ? 21600 : 900, priority: 80,
      });
      assert.equal(w.document.querySelector("#dialog").open, false);
    } finally { dom.window.close(); }
  });
}
test("review renders untrusted draft text safely, resolves the actual recipient and submits the reviewed revision", async () => {
  const { dom, w, calls } = await dashboard();
  w.document.querySelector('[data-nav="actions"]').click();
  await settle();
  assert.equal(w.document.querySelectorAll('img[src="x"]').length, 0);
  w.document.querySelector('[data-action="action-detail"]').click();
  await settle();
  assert.match(
    w.document.querySelector("#dialog").textContent,
    /Expected recipient/,
  );
  assert.match(
    w.document.querySelector("#dialog").textContent,
    /recipient@example.invalid/,
  );
  w.document.querySelector('[data-action="approve-action"]').click();
  await settle();
  assert.equal(calls.filter((c) => c.url === "/api/actions").length, 0);
  w.document.querySelector("[data-confirm-accept]").click();
  await settle();
  assert.ok(
    calls.some(
      (c) =>
        c.url === "/api/actions" &&
        c.body.revision === 3 &&
        c.body.action === "approve",
    ),
  );
  dom.window.close();
});
test("renewal evidence is escaped and approval submits the displayed evidence token", async () => {
  const token = "a".repeat(64);
  const {dom,w,calls}=await dashboard({reviewResponse:{review:{can_approve:true,message:"Current evidence",basis_hash:token,renewal:"review_required",facts:{question:'<img src=x onerror="bad()">'},linked:[{id:"peer",material:{quote:100}}],constraints:[]}}});
  w.document.querySelector('[data-nav="actions"]').click();await settle();
  w.document.querySelector('[data-action="action-detail"]').click();await settle();
  assert.match(w.document.querySelector('#dialog').textContent,/Evidence covered by this review/);
  assert.equal(w.document.querySelectorAll('img[src="x"]').length,0);
  assert.ok(w.document.querySelector('[data-action="link-reviews"]'));
  assert.ok(w.document.querySelector('[data-action="review-history"]'));
  w.document.querySelector('[data-action="approve-action"]').click();await settle();
  w.document.querySelector('[data-confirm-accept]').click();await settle();
  assert.equal(calls.find(c=>c.url==='/api/actions').body.review_basis_hash,token);
  dom.window.close();
});

test("finance obligation view renders amounts and settlement actions instead of the findings layout", async () => {
  const { dom, w } = await dashboard();
  w.document.querySelector('[data-nav="finance"]').click();
  await settle();
  const select = w.document.querySelector("#finance-view");
  select.value = "ledger";
  select.dispatchEvent(new w.Event("change"));
  await settle();
  assert.match(w.document.querySelector("main").textContent, /Invoice 1/);
  assert.match(w.document.querySelector("main").textContent, /INR 100/);
  assert.ok(w.document.querySelector('[data-action="ledger-paid"]'));
  dom.window.close();
});

test("sidebar collapse and scroll persist through navigation, with a shared header", async () => {
  const { dom, w } = await dashboard();
  const nav = w.document.querySelector(".sidebar nav");
  nav.scrollTop = 230;
  w.document.querySelector('[data-action="collapse-sidebar"]').click();
  await settle();
  assert.equal(w.localStorage.getItem("medbridge-agent-sidebar"), "collapsed");
  w.document.querySelector('[data-nav="actions"]').click();
  await settle();
  assert.equal(w.document.querySelector(".sidebar nav").scrollTop, 230);
  assert.equal(w.document.body.classList.contains("sidebar-collapsed"), true);
  assert.ok(w.document.querySelector(".topbar .brand"));
  assert.doesNotMatch(w.document.body.textContent, /Independent dashboard/);
  dom.window.close();
});
test("notifications overlap independently and dismissal preserves the other message", async () => {
  const { dom, w } = await dashboard();
  w.eval('toast("First saved"); toast("Second saved")');
  const messages = w.document.querySelectorAll(".toast-message");
  assert.equal(messages.length, 2);
  assert.equal(messages[0].style.getPropertyValue("--toast-depth"), "1");
  assert.equal(messages[1].style.getPropertyValue("--toast-depth"), "0");
  messages[1].querySelector("button").click();
  await new Promise((r) => setTimeout(r, 210));
  assert.equal(w.document.querySelectorAll(".toast-message").length, 1);
  assert.match(w.document.querySelector("#toast").textContent, /First saved/);
  dom.window.close();
});
test("cancelling a review confirmation makes no mutation", async () => {
  const { dom, w, calls } = await dashboard();
  w.document.querySelector('[data-nav="actions"]').click();
  await settle();
  w.document.querySelector('[data-action="action-detail"]').click();
  await settle();
  w.document.querySelector('[data-action="reject-action"]').click();
  await settle();
  w.document.querySelector("[data-confirm-cancel]").click();
  await settle();
  assert.equal(calls.filter((c) => c.url === "/api/actions").length, 0);
  assert.equal(w.document.querySelector("#dialog").open, true);
  dom.window.close();
});

test("unavailable case reviews show the reason and cannot be approved or refreshed", async () => {
  const { dom, w } = await dashboard({
    reviewResponse: {
      recipient: null,
      review: {
        can_approve: false,
        can_refresh: false,
        code: "RECORD_UNAVAILABLE",
        message: "This case no longer exists.",
      },
    },
  });
  w.document.querySelector('[data-nav="actions"]').click();
  await settle();
  w.document.querySelector('[data-action="action-detail"]').click();
  await settle();
  assert.match(
    w.document.querySelector("#dialog").textContent,
    /This case no longer exists/,
  );
  assert.equal(
    w.document.querySelector('[data-action="approve-action"]'),
    null,
  );
  assert.equal(
    w.document.querySelector('[data-action="refresh-action"]'),
    null,
  );
  assert.ok(w.document.querySelector('[data-action="reject-action"]'));
  dom.window.close();
});

test("each stacked message expires on its own timer", async () => {
  const { dom, w } = await dashboard();
  let clock = 0, sequence = 0;
  const timers = new Map();
  w.Date.now = () => clock;
  w.setTimeout = (callback, delay = 0) => { const id = ++sequence; timers.set(id, { callback, at: clock + delay }); return id; };
  w.clearTimeout = id => timers.delete(id);
  const advance = ms => {
    const until = clock + ms;
    for (;;) {
      const next = [...timers].filter(([, t]) => t.at <= until).sort((a,b) => a[1].at - b[1].at)[0];
      if (!next) break;
      clock = next[1].at; timers.delete(next[0]); next[1].callback();
    }
    clock = until;
  };
  w.eval('toast("First saved")'); advance(1100);
  w.eval('toast("Second saved")'); advance(6100);
  assert.equal(w.document.querySelectorAll(".toast-message").length, 1);
  assert.match(w.document.querySelector("#toast").textContent, /Second saved/);
  advance(1100);
  assert.equal(w.document.querySelectorAll(".toast-message").length, 0);
  dom.window.close();
});

test("modal feedback remains in the top layer until close",async()=>{
  const {dom,w}=await dashboard();
  try {
    w.dialog("Review","");
    w.toast("Failed",true);
    w.toast("Saved");
    const d=w.document.querySelector("#dialog");
    assert.ok(d.querySelector('#toast [role="alert"][data-tone="error"]'));
    assert.ok(d.querySelector('#toast [role="status"][data-tone="success"]'));
    d.close();
    d.dispatchEvent(new w.Event("close"));
    assert.ok(w.document.querySelector("body > #toast"));
  } finally { dom.window.close(); }
});

test("run outcomes distinguish empty campaigns and scheduled yields",async()=>{
 const {dom,w}=await dashboard();
 try{
  assert.match(w.runResult({agent_id:"outreach",status:"succeeded",summary:{campaigns:0}}),/No active campaigns/);
  assert.match(w.runResult({status:"queued",error_code:"SERVERLESS_YIELD"}),/Waiting/);
  assert.equal(w.runResult({status:"succeeded",summary:{drafted:2,body:"private",elapsed_ms:50}}),"drafted · 2");
 }finally{dom.window.close()}
});
