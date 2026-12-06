import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
const code = await readFile(
  new URL("../public/app.js", import.meta.url),
  "utf8",
);
const settle = () => new Promise((r) => setTimeout(r, 30));
async function dashboard() {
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
        recipient: {
          full_name: "Expected recipient",
          email: "recipient@example.invalid",
          role: "patient",
        },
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
  assert.match(w.document.body.textContent, /Your operations, connected/);
  assert.equal(w.document.querySelectorAll("[data-nav]").length, 12);
  assert.match(w.document.body.textContent, /Worker offline/);
  dom.window.close();
});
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
