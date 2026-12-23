const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
let iconSequence = 0;
const icon = (name) => {
  const assets = {
    grid: "layout-dashboard", agent: "bot", run: "agent-run",
    check: "check-circle2", finance: "credit-card", chat: "message-square",
    partner: "heart-handshake", source: "globe2", file: "file-text",
    send: "send", pen: "edit", settings: "agent-sliders",
    arrow: "arrow-up-right", collapse: "panel-left-close", clock: "clock",
  };
  const asset = assets[name];
  if (asset) {
    const id = `agent-icon-${++iconSequence}`;
    const arrow = name === "arrow";
    const size = arrow ? 16 : 18;
    const inset = arrow ? 3 : 0;
    const extent = arrow ? 18 : 24;
    return `<svg class="agent-ui-icon${arrow ? " agent-action-arrow" : ""}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><defs><mask id="${id}" x="0" y="0" width="24" height="24" maskUnits="userSpaceOnUse" mask-type="alpha"><image href="/assets/icons/${asset}.webp" x="${inset}" y="${inset}" width="${extent}" height="${extent}"/></mask></defs><rect width="24" height="24" stroke="none" fill="currentColor" mask="url(#${id})"/></svg>`;
  }
  const paths = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    agent:
      '<rect x="4" y="7" width="16" height="14" rx="4"/><path d="M12 3v4M8 13h.01M16 13h.01M9 17h6M1 12h3M20 12h3"/>',
    run: '<path d="m10 5 10 7-10 7zM4 5v14"/>',
    check: '<path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="10"/>',
    finance:
      '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 10h18M7 15h3"/>',
    chat: '<path d="M21 11a8 8 0 0 1-8 8H5l-4 3V9a8 8 0 0 1 8-8h4a8 8 0 0 1 8 8zM7 8h8M7 12h5"/>',
    partner: '<path d="m2 9 4-4 6 3 6-3 4 4-4 7-4 3-4-2-4 1zM8 10l4 4 4-4"/>',
    source:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 4 5 14 0 18-5-4-5-14 0-18"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5"/>',
    send: '<path d="m22 2-7 20-4-9L2 9zM22 2 11 13"/>',
    pen: '<path d="m16 3 5 5-12 12-7 2 2-7zM13 6l5 5"/>',
    settings:
      '<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="3"/><circle cx="16" cy="17" r="3"/>',
    arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
    collapse:
      '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-11-3 3 3 3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">${paths[name] || paths.grid}</svg>`;
};
const brand = `<span class="brand"><img src="/assets/medbridge-logo.webp" alt=""><span>MedBridge <em>India</em></span></span>`;
const NAV = [
  ["overview", "Overview", "grid"],
  ["agents", "Agent team", "agent"],
  ["jobs", "Run history", "run"],
  ["actions", "Review inbox", "check"],
  ["finance", "Finance watch", "finance"],
  ["enquiries", "Care enquiries", "chat"],
  ["partners", "Partner success", "partner"],
  ["quality", "Quality findings", "check"],
  ["sources", "Source registry", "source"],
  ["providers", "Provider review", "source"],
  ["evidence", "Evidence library", "file"],
  ["outreach", "Outreach desk", "send"],
  ["content", "Content studio", "pen"],
  ["settings", "Settings & audit", "settings"],
];
const headings = {
  quality: ["Operational issues to resolve", "Inspect blocked drafts, stale sources and overdue work. Open the evidence before resolving a finding."],
  providers: ["Review discovered providers", "Verify the official source, identity and branch before publishing. Discovery samples do not establish full city or disease coverage."],
  overview: [
    "Your operations, connected.",
    "A live view of the work your agents are doing, what needs a person, and what happens next.",
  ],
  agents: [
    "A team with clear responsibilities.",
    "Each agent has a schedule, a bounded workload and a visible outcome. Configure the cadence to match your operation.",
  ],
  jobs: [
    "Every run leaves a trail.",
    "Inspect completed steps, checkpoints and failures. Retries preserve action identities so the same work is not dispatched twice.",
  ],
  actions: [
    "Your judgement, before action.",
    "Review exact recipients, text, source evidence and quality checks. Nothing here is a sent message until execution is confirmed.",
  ],
  finance: [
    "Know what is waiting.",
    "Monitor consultation payments and explicitly recorded obligations. Agents never charge cards, move funds or infer debts from estimates.",
  ],
  enquiries: [
    "The next conversation matters.",
    "Patient questions, hospital quote responses and human handoffs, prioritised across India and international care journeys.",
  ],
  partners: [
    "Keep the practical journey moving.",
    "Spot waiting service enquiries, business reviews and delayed ground support. Customer reports stay in their authorised cases.",
  ],
  sources: [
    "Good work starts with good sources.",
    "Use official public APIs and reviewed sources. Request limits, terms-review dates, conditional fetches and robots rules are enforced.",
  ],
  evidence: [
    "A source for every claim.",
    "Inspect provenance before accepting a record. Changed source content returns to review; research metadata is not a clinical endorsement.",
  ],
  outreach: [
    "Partnerships begin with relevance.",
    "Prepare focused NGO, provider and service campaigns. Add eligible contacts, document permission, then review every personalised draft.",
  ],
  content: [
    "Useful content, with evidence.",
    "Create briefs from accepted evidence. Review original drafts, citations and claims before publishing to the portal insights page.",
  ],
  settings: [
    "Keep autonomy within your limits.",
    "Control the system, daily budgets and access. Secrets stay on the server and worker, never in this dashboard.",
  ],
};
let state = {
    tab: location.hash.slice(1) || "overview",
    overview: null,
    page: 0,
    filter: "",
    data: null,
    outreachTab: "campaigns",
    contentTab: "briefs",
    loading: false,
  },
  modalSave = null,
  recordRequest = 0,
  sidebarScroll = 0,
  reviewedAction = null,
  polling = false;
async function api(path, body) {
  const r = await fetch(path, {
    credentials: "same-origin",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await r.json();
  if (!r.ok) {
    if (r.status === 401) {
      showLogin();
    }
    throw Object.assign(
      Error(data.error || "The operation could not be completed"),
      { code: data.code, status: r.status },
    );
  }
  return data;
}
const notices = [];
let noticesPaused = false;
function layoutToasts() {
  const stack = $("#toast");
  const expanded =
    stack.matches(":hover") || stack.contains(document.activeElement);
  if (expanded !== noticesPaused) {
    noticesPaused = expanded;
    for (const n of notices) {
      clearTimeout(n.timer);
      if (expanded)
        n.remaining = Math.max(0, n.remaining - (Date.now() - n.started));
      else startNotice(n);
    }
  }
  let offset = 0;
  [...notices].reverse().forEach((n, depth) => {
    n.el.hidden = depth > 3;
    n.el.style.setProperty("--toast-depth", Math.min(depth, 3));
    n.el.style.setProperty("--toast-offset", offset + "px");
    n.el.style.zIndex = notices.length - depth;
    offset += depth < 4 ? (n.el.offsetHeight || 58) + 8 : 0;
  });
  stack.dataset.expanded = String(expanded);
  stack.style.height = notices.length
    ? (expanded
        ? offset - 8
        : (notices.at(-1).el.offsetHeight || 58) +
          Math.min(notices.length - 1, 3) * 14) + "px"
    : "0px";
}
function startNotice(n) {
  n.started = Date.now();
  n.timer = setTimeout(() => dismissNotice(n), n.remaining);
}
function dismissNotice(n) {
  clearTimeout(n.timer);
  if (n.leaving) return;
  n.leaving = true;
  n.el.classList.add("leaving");
  setTimeout(() => {
    n.el.remove();
    notices.splice(notices.indexOf(n), 1);
    layoutToasts();
  }, 180);
}
function toast(message, isError = false) {
  const stack = $("#toast"),
    el = document.createElement("div");
  const error =
    isError ||
    /error|failed|could not|couldn't|unable|unavailable|not permitted/i.test(
      message,
    );
  el.className = "toast-message";
  el.dataset.tone=error?"error":/saved|success|registered|created|queued|approved|updated|posted|copied|sent|completed|removed|enabled|disabled/i.test(message)?"success":"info";
  el.setAttribute("role", error ? "alert" : "status");
  const text = document.createElement("span");
  text.textContent = message;
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Dismiss message");
  el.append(text, close);
  stack.append(el);
  const n = { el, remaining: error ? 12000 : 7000, started: Date.now() };
  close.onclick = () => dismissNotice(n);
  notices.push(n);
  if (!noticesPaused) startNotice(n);
  stack.onmouseenter =
    stack.onmouseleave =
    stack.onfocusin =
      () => layoutToasts();
  stack.onfocusout = () => setTimeout(layoutToasts, 0);
  layoutToasts();
}
window.addEventListener("resize", layoutToasts);
const date = (v) =>
  v
    ? new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(v))
    : "—";
const age = (v) =>
  !v
    ? "Never"
    : Date.now() - Date.parse(v) < 90000
      ? "Just now"
      : Math.floor((Date.now() - Date.parse(v)) / 60000) < 60
        ? Math.floor((Date.now() - Date.parse(v)) / 60000) + "m ago"
        : Math.floor((Date.now() - Date.parse(v)) / 3600000) + "h ago";
const badge = (s, label) =>
  `<span class="badge ${esc(s)}">${esc(label || String(s || "").replaceAll("_", " "))}</span>`;
const priority = (p) =>
  `<span class="priority ${p >= 90 ? "urgent" : ""}" title="Priority ${esc(p)} of 100">${[20, 40, 60, 80, 95].map((n) => `<i class="${p >= n ? "on" : ""}"></i>`).join("")} <small>${esc(p)}</small></span>`;
const button = (label, action, id = "", cls = "") =>
  `<button class="${cls}" data-action="${action}" data-id="${esc(id)}">${label}</button>`;
const empty = (title, body) =>
  `<div class="empty"><div class="empty-icon">${icon("check")}</div><h3>${esc(title)}</h3><p>${esc(body)}</p></div>`;
const json = (v) =>
  `<pre class="json">${esc(JSON.stringify(v, null, 2))}</pre>`;
function portalLink(row) {
  const base = state.overview.readiness.portal;
  if (
    !["consultation", "case", "business", "partner_enquiry"].includes(
      row.entity_type,
    ) ||
    !row.entity_id
  )
    return "";
  const target =
    base +
    "/agent-context?" +
    new URLSearchParams({ type: row.entity_type, id: row.entity_id });
  return `<a class="action-link" href="${esc(target)}" target="_blank" rel="noopener" title="Sign in to the main portal as an administrator">Open portal ${icon("arrow")}</a>`;
}
function showLogin() {
  for (const n of notices) {
    clearTimeout(n.timer);
    n.el.remove();
  }
  notices.splice(0);
  layoutToasts();
  state.overview = null;
  $("#app").innerHTML =
    `<main class="auth">${brand}<p class="eyebrow top-gap">Agent Operations</p><h1>A clearer view of the work behind care.</h1><p>Sign in using your MedBridge administrator account. This workspace runs separately from the patient portal.</p><form id="login"><label class="field">Email<input name="email" type="email" autocomplete="username" required></label><label class="field">Password<input name="password" type="password" autocomplete="current-password" required></label><p class="login-error" id="login-error" role="alert"></p><button class="primary">Open operations workspace →</button></form><p class="text-xs">Patient, specialist and partner accounts cannot access this console.</p></main>`;
  $("#login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = e.currentTarget.querySelector("button");
    b.disabled = true;
    try {
      const loginResult = await api(
        "/api/login",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      if (loginResult.mfa_required) {
        showMfa();
        return;
      }
      await refresh();
    } catch (err) {
      toast(err.message,true);
    } finally {
      b.disabled = false;
    }
  });
}
function showMfa() {
  $("#app").innerHTML =
    `<main class="auth">${brand}<h1>Verify your sign-in</h1><p>Enter the six-digit code from your authenticator app.</p><form id="mfa"><label class="field">Code<input name="code" inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code" required></label><p id="mfa-error" role="alert"></p><button class="primary">Verify</button></form><button id="mfa-back">Back to sign in</button></main>`;
  $("#mfa-back").addEventListener("click", showLogin);
  $("#mfa").addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = e.currentTarget.querySelector("button");
    button.disabled = true;
    try {
      await api("/api/mfa", Object.fromEntries(new FormData(e.currentTarget)));
      await refresh();
    } catch (err) {
      toast(err.message,true);
    } finally {
      button.disabled = false;
    }
  });
}
function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle("sidebar-collapsed", collapsed);
  const control = $('[data-action="collapse-sidebar"]');
  control?.setAttribute(
    "aria-label",
    collapsed ? "Expand sidebar" : "Collapse sidebar",
  );
  control?.setAttribute("aria-expanded", String(!collapsed));
}
function confirmDecision(title, message, label = "Confirm", danger = true) {
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.className = "confirmation-dialog";
    d.setAttribute("aria-labelledby", "confirmation-title");
    const stack=$("#toast");
    d.innerHTML = `<div class="dialog-head"><h2 id="confirmation-title">${esc(title)}</h2></div><div class="dialog-body"><p class="prose">${esc(message)}</p></div><div class="dialog-foot"><button type="button" data-confirm-cancel>Keep unchanged</button><button type="button" data-confirm-accept class="${danger ? "danger" : "primary"}">${esc(label)}</button></div>`;
    document.body.append(d);
    d.append(stack);
    const finish = (accepted) => {
      ($("#dialog").open?$("#dialog"):document.body).append(stack);
      d.close();
      d.remove();
      resolve(accepted);
    };
    d.querySelector("[data-confirm-cancel]").onclick = () => finish(false);
    d.querySelector("[data-confirm-accept]").onclick = () => finish(true);
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      finish(false);
    });
    d.showModal();
    d.querySelector("[data-confirm-cancel]").focus();
  });
}
function workerRecent(w) {
  const maxAge = w.id === "serverless" ? 40 * 60000 : 120000;
  return !["stopped", "failed"].includes(w.status) && Date.now() - Date.parse(w.heartbeat_at) < maxAge;
}
function workerLabel(d, live) {
  return d.settings.paused ? "System paused" : live ? (d.readiness.free_mode ? "Scheduled worker healthy" : "Worker connected") : (d.readiness.free_mode ? "Awaiting scheduled run" : "Worker offline");
}
function shell() {
  const d = state.overview,
    live = d.workers.some(workerRecent);
  sidebarScroll = $(".sidebar nav")?.scrollTop ?? sidebarScroll;
  const title = NAV.find((n) => n[0] === state.tab)?.[1] || "Operations";
  const initials = d.actor.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("");
  $("#app").innerHTML =
    `<header class="topbar"><div class="header-identity"><button class="mobile-toggle" data-action="menu" aria-label="Open navigation">☰</button><a href="#overview" aria-label="MedBridge operations overview">${brand}</a><span class="title">${esc(title)}</span></div><div class="top-actions"><span class="live"><i class="dot ${live && !d.settings.paused ? "" : "off"}"></i>${workerLabel(d, live)}</span><button class="header-reviews" data-action="nav-reviews" aria-label="Open review inbox">${icon("check")}<span>${d.counts.review || 0}</span></button><details class="account-menu"><summary class="avatar" aria-label="Account menu">${esc(initials)}</summary><div><strong>${esc(d.actor.name)}</strong><span>Administrator · Agent operations</span>${languageMenu()}<a href="${esc(d.readiness.portal + "/admin")}" target="_blank" rel="noopener">Open main portal ${icon("arrow")}</a>${button("Sign out", "logout")}</div></details></div></header><div class="menu-backdrop" data-action="menu"></div><aside class="sidebar"><div class="sidebar-heading"><span>Your workspace</span><button data-action="collapse-sidebar" aria-label="Collapse sidebar" aria-expanded="true">${icon("collapse")}</button></div><nav aria-label="Agent operations">${NAV.map(([id, label, i]) => `<button class="nav-item ${state.tab === id ? "active" : ""}" data-nav="${id}" title="${esc(label)}" ${state.tab === id ? 'aria-current="page"' : ""}>${icon(i)}<span>${label}</span>${id === "actions" && d.counts.review ? `<span class="count">${d.counts.review}</span>` : ""}</button>`).join("")}</nav><footer class="sidebar-foot"><a href="${esc(d.readiness.portal + "/admin")}" target="_blank" rel="noopener" title="Back to portal">${icon("arrow")}<span>Back to portal</span></a></footer></aside><div class="workspace"><main id="main" class="content" tabindex="-1"></main></div>`;
  $(".sidebar nav").scrollTop = sidebarScroll;
  setSidebarCollapsed(
    localStorage.getItem("medbridge-agent-sidebar") === "collapsed",
  );
  render();
}
function pageHeader(actions = "") {
  const h = headings[state.tab] || headings.overview;
  return `<div class="page-heading"><div><h1>${esc(NAV.find((n) => n[0] === state.tab)?.[1] || "Operations")}</h1><p class="intro">${h[1]}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ""}</div>`;
}
function runResult(run){
 if(run.status!=="succeeded")return run.error_code==="SERVERLESS_YIELD"?"Waiting for the next scheduled run":run.status==="failed"?"Review the failure in run details":"";
 const s=run.summary||{};
 if(run.agent_id==="outreach"&&s.campaigns===0)return "No active campaigns. Review outreach setup.";
 if(run.agent_id==="outreach"&&s.eligible_contacts===0)return "No eligible contacts. Check campaign consent and filters.";
 const counts=Object.entries(s).filter(([key,v])=>typeof v==="number"&&/^[a-z_]+$/.test(key)&&!/(duration|elapsed|tokens|_ms)/.test(key));
 return counts.length?counts.map(([k,v])=>k.replaceAll("_"," ")+" · "+v).join(" / "):"Open run details to inspect recorded outputs";
}
function overview() {
  const d = state.overview,
    c = d.counts;
  return (
    pageHeader(button("Refresh", "refresh")) +
    `<details class="panel"><summary>Agent performance · latest ${d.recent_runs.length} runs across the team</summary>
    <ul class="activity-list">${d.agents.map(a=>{
      const rows=d.recent_runs.filter(r=>r.agent_id===a.id);
      const done=rows.filter(r=>r.status==="succeeded");
      const output=done.filter(r=>Object.entries(r.summary||{}).some(([key,n])=>/^(drafted|created|published|inserted|findings|evidence|outputs|alerts|flagged|imported)$/.test(key)&&typeof n==="number"&&n>0));
      return `<li><strong>${esc(a.name||a.id)}</strong><small>${rows.length?done.length+" succeeded · "+rows.filter(r=>r.status==="failed").length+" failed · "+output.length+" with positive output counters":"No runs in this sample"}</small></li>`;
    }).join("")}</ul><small>Missing counters cannot establish whether work was produced.</small></details>` +
    `<div class="stats">${[
      [
        c.review,
        "Awaiting your review",
        "Exact actions, before execution",
        true,
      ],
      [c.urgent, "Priority findings", "Operational priority 85 or higher"],
      [c.running, "Running now", c.queued + " jobs waiting in the queue"],
      [c.evidence, "Evidence to review", "New or changed source records"],
    ]
      .map(
        ([n, l, s, f]) =>
          `<div class="stat ${f ? "featured" : ""}"><span class="label">${l}</span><div class="number">${n}</div><small>${s}</small></div>`,
      )
      .join(
        "",
      )}</div><div class="grid-two"><section class="panel"><div class="panel-header"><h2>Recent activity</h2>${button("All runs →", "nav-jobs", "", "text-button")}</div>${
      d.recent_runs.length
        ? `<ul class="activity-list">${d.recent_runs
            .slice(0, 8)
            .map(
              (r) =>
                `<li><div class="agent-icon">${icon("agent")}</div><div><strong>${esc(d.agents.find((a) => a.id === r.agent_id)?.name || r.agent_id)}</strong><small>${age(r.created_at)} · attempt ${r.attempts || 0}</small><small>${esc(runResult(r))}</small></div><div class="right">${button(badge(r.status), "job", r.id, "text-button")}</div></li>`,
            )
            .join("")}</ul>`
        : empty(
            "Ready for the first run",
            "Start the worker or enable the Supabase schedule. Scheduled jobs and manual runs appear here with real step history.",
          )
    }</section><div><section class="insight-card"><p class="eyebrow">Your next step</p><h2>${c.review ? "Put your judgement where it matters." : "A team that shows its work."}</h2><p>${c.review ? "Review the action inbox. Check the recipient, content and evidence, then approve or reject each proposed action." : "Agents monitor and prepare work. Messages and publications wait for a named administrator’s approval."}</p></section><section class="panel"><div class="panel-header"><h2>Connections & limits</h2></div><div class="panel-body"><div class="readiness">${[
      [d.readiness.drafting_mode === "template" ? "No-API draft templates" : "Drafting model", d.readiness.drafting_mode === "template" || d.readiness.model],
      ["Email delivery", d.readiness.email],
      ["Gateway reconciliation", d.readiness.gateway],
      ["Review renewal guard", d.readiness.review_renewal?.available],
    ]
      .map(
        ([l, v]) =>
          `<div><span>${l}</span>${badge(v ? "accepted" : "paused", v ? "Configured" : "Not enabled")}</div>`,
      )
      .join(
        "",
      )}<div><span>Portal connection</span>${badge("accepted", "Connected")}</div></div><div class="usage-row"><div class="metric-line"><span>Model budget reserved today</span><strong>${d.usage.find((u) => u.kind === "model_tokens")?.units || 0} / ${d.settings.model_tokens_per_day}</strong></div><p class="muted text-xs">Conservative token reservations include input and output, including failed calls.</p><div class="metric-line"><span>Email slots reserved today</span><strong>${d.usage.find((u) => u.kind === "emails")?.units || 0} / ${d.settings.emails_per_day}</strong></div></div></div></section></div></div>`
  );
}
function agents() {
  const d = state.overview;
  return (
    pageHeader() +
    `<div class="agent-grid">${d.agents.map((a) => `<article class="agent-card" data-agent="${esc(a.id)}"><div class="agent-top"><span class="agent-icon">${icon(a.id === "finance" ? "finance" : a.id === "research" ? "source" : a.id === "content" ? "pen" : "agent")}</span>${badge(a.enabled ? "accepted" : "paused", a.enabled ? "Enabled" : "Paused")}</div><div><h2>${esc(a.name)}</h2><p class="top-gap">${esc(a.purpose)}</p></div><div class="metric-line"><span>Every ${Math.round((d.readiness.free_mode ? Math.max(21600, a.interval_seconds) : a.interval_seconds) / 60)} minutes</span><span>Priority ${a.priority}</span></div><footer>${button("Configure", "configure-agent", a.id, "text-button")}${button(d.readiness.free_mode ? "Queue run →" : "Run now →", "run-agent", a.id)}</footer></article>`).join("")}</div><div class="note">Pausing an agent stops new claims for that agent. A run already executing can finish. The global pause also stops claims and approved action dispatch. Work history and review decisions remain available.</div>`
  );
}
function controls(type, extra = "") {
  const statuses = {
    providers: ["pending", "published", "rejected", "duplicate"],
    jobs: ["queued", "running", "succeeded", "failed", "cancelled"],
    actions: [
      "proposed",
      "approved",
      "executing",
      "succeeded",
      "failed",
      "unknown",
      "rejected",
      "stale",
    ],
    findings: ["open", "resolved", "muted"],
    evidence: ["pending", "accepted", "rejected"],
    ledger: ["open", "paid", "cancelled"],
    campaigns: ["draft", "active", "paused", "completed"],
    briefs: ["queued", "drafted", "published", "cancelled"],
  };
  return `<div class="toolbar"><div class="filters">${statuses[type] ? `<select aria-label="Filter status" id="status-filter"><option value="">All statuses</option>${statuses[type].map((s) => `<option value="${s}" ${state.filter === s ? "selected" : ""}>${s.replaceAll("_", " ")}</option>`).join("")}</select>` : ""}${extra}</div><p>${state.data?.count || 0} records · 50 per page</p></div>`;
}
function paginate() {
  const d = state.data;
  if (!d || d.count <= 50) return "";
  return `<div class="pagination"><span>Page ${state.page + 1} of ${Math.ceil(d.count / 50)}</span><div class="row-actions">${state.page ? button("← Previous", "previous") : ""}${(state.page + 1) * 50 < d.count ? button("Next →", "next") : ""}</div></div>`;
}
function table(
  headers,
  rows,
  emptyTitle = "Nothing waiting here",
  emptyBody = "New records will appear after the relevant agent runs or you add them.",
) {
  return `<section class="panel">${
    rows.length
      ? `<div class="table-scroll"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
          .map((row) => {
            let index = 0;
            return row.replace(
              /<td>/g,
              () => `<td data-label="${esc(headers[index++])}">`,
            );
          })
          .join("")}</tbody></table></div>`
      : empty(emptyTitle, emptyBody)
  }</section>`;
}
function recordView() {
  const d = state.data?.records || [],
    tab = state.tab;
  let type = collection();
  let content = "";
  if (tab === "providers")
    content = table(["Provider", "City", "State", "Actions"],d.map(r=>`<tr><td>${esc(r.record.name)}<div class="sub">${esc(r.record.kind)} · ${esc(r.record.attribution)}</div></td><td>${esc(r.record.discovery_city)}</td><td>${badge(r.status)}</td><td>${button("Review candidate","provider-review",r.id)}</td></tr>`),"No candidates yet","Register map discovery, then queue Source research. Source registry displays fetch failures.");
  else if (tab === "jobs")
    content = `<section class="panel"><h2>Outputs by agent</h2><small>Current page of runs · open a run to see the recorded results</small>
    ${(state.overview?.agents||[]).map(a=>{
      const runs=d.filter(r=>r.agent_id===a.id);
      return `<details><summary>${esc(a.name||a.id)} · ${runs.length}</summary><ul class="activity-list">${runs.map(r=>`<li><div><strong>${date(r.created_at)} · ${esc(r.status)}</strong><small>${esc(runResult(r)||"Review progress")}</small></div>${button("View output","job",r.id,"text-button")}</li>`).join("")||"<li>No matching runs on this page</li>"}</ul></details>`;
    }).join("")}</section>` + table(
      ["Agent / run", "State", "Attempt", "Started", "Actions"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.agent_id)}</strong><div class="sub">${esc(r.id.slice(0, 8))}</div></td><td>${badge(r.status)}</td><td>${r.attempts} / ${r.max_attempts}</td><td>${date(r.started_at || r.created_at)}${r.error_code ? `<div class="sub">${esc(r.error_code)}</div>` : ""}</td><td>${button("Inspect →", "job", r.id, "text-button")}${r.status === "failed" ? button("Retry", "retry-job", r.id, "text-button") : r.status === "queued" ? button("Cancel", "cancel-job", r.id, "text-button") : ""}</td></tr>`,
      ),
    );
  else if (tab === "actions")
    content = `<section class="panel"><h2>Review outcomes on this page</h2>${[...new Set(d.map(r=>r.status))].map(key=>`<span class="sub">${esc(key)} · ${d.filter(r=>r.status===key).length} &nbsp;</span>`).join("")}</section>` + table(
      ["Proposed action", "Agent", "Priority", "State", "Review"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.kind === "case_reply" ? "Patient reply ready for review" : r.title)}</strong><div class="sub">${esc(r.kind.replaceAll("_", " "))} · ${date(r.created_at)}${r.quality?.pass === false ? " · Quality issues" : ""}</div></td><td>${esc(r.agent_id)}</td><td>${priority(r.priority)}</td><td>${badge(r.status)}</td><td>${button("Review draft", "action-detail", r.id, "primary")}</td></tr>`,
      ),
      "No actions to review",
      "Agents prepare drafts and reminders from real portal work. No sample messages or recipients have been seeded.",
    );
  else if (type === "findings")
    content = table(
      ["Finding", "Priority", "Evidence", "State", "Actions"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.title)}</strong><div class="sub">${esc(r.detail)}</div></td><td>${priority(r.priority)}</td><td>${button("View evidence", "finding", r.id, "text-button")}</td><td>${badge(r.state)}</td><td><div class="row-actions">${portalLink(r)}${r.state === "open" ? button("Resolve", "resolve-finding", r.id) : ""}</div></td></tr>`,
      ),
    );
  else if (tab === "sources")
    content = table(
      ["Source / permission", "Cadence", "Health", "State", "Actions"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.name)}</strong><div class="sub"><a href="${esc(r.permission_url)}" target="_blank" rel="noopener">Permission reference ↗</a> · ${esc(r.kind)}</div></td><td>Every ${Math.round(r.interval_seconds / 3600)}h<div class="sub">${r.requests_per_day} requests/day cap</div></td><td>${r.failures ? badge("failed", r.last_error) : badge("accepted", r.last_fetched_at ? "Checked" : "Not fetched")}<div class="sub">${age(r.last_fetched_at)}</div></td><td>${badge(r.enabled ? "accepted" : "paused", r.enabled ? "Enabled" : "Paused")}</td><td>${button("Details", "source-detail", r.id, "text-button")}${button(r.enabled ? "Pause" : "Enable", "source-toggle", r.id, "text-button")}</td></tr>`,
      ),
      "Add your reviewed sources",
      "Start with the official API connectors or register a permitted official website. A robots.txt allowance alone does not establish reuse rights.",
    );
  else if (tab === "evidence")
    content =
      `<div class="cards">${d.map((r) => `<article class="document-card"><div class="flex">${badge(r.review_status)}<span class="muted text-xs">${esc(r.metadata?.type)} · ${age(r.fetched_at)}</span></div><h3>${esc(r.title)}</h3><p class="prose">${esc(r.excerpt)}</p><footer><a href="${esc(r.url)}" target="_blank" rel="noopener">Read original ↗</a>${button("Review evidence", "evidence-detail", r.id, "text-button")}</footer></article>`).join("")}</div>` +
      (d.length
        ? ""
        : empty(
            "No source evidence yet",
            "Register reviewed sources and run Source research. Retrieved records appear here with provenance and a pending review status.",
          ));
  else if (type === "ledger")
    content = table(
      [
        "Obligation / reference",
        "Direction",
        "Amount",
        "Due",
        "State",
        "Actions",
      ],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.reference)}</strong><div class="sub">${esc(r.description)}</div></td><td>${esc(r.direction)}</td><td>${esc(r.currency)} ${(Number(r.amount_minor) / 10 ** new Intl.NumberFormat("en", { style: "currency", currency: r.currency }).resolvedOptions().maximumFractionDigits).toLocaleString(undefined, { minimumFractionDigits: new Intl.NumberFormat("en", { style: "currency", currency: r.currency }).resolvedOptions().maximumFractionDigits })}</td><td>${date(r.due_at)}</td><td>${badge(r.status)}</td><td>${button("View", "ledger-detail", r.id, "text-button")}${r.status === "open" ? button("Reconcile", "ledger-paid", r.id, "text-button") : ""}</td></tr>`,
      ),
      "No recorded obligations",
      "Add agreed invoices or settlement obligations with an evidence reference. A quote or estimated payout is not automatically a debt.",
    );
  else if (type === "contacts")
    content = table(
      ["Contact", "Audience", "Country / language", "Permission", "Actions"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.organization)}</strong><div class="sub">${esc(r.name)} · ${esc(r.email)}</div></td><td>${esc(r.kind)}</td><td>${esc(r.country)}<div class="sub">${esc(r.language)}</div></td><td>${badge(r.outreach_allowed && !r.suppressed_at ? "accepted" : "paused", r.suppressed_at ? "Unsubscribed" : r.outreach_allowed ? "Eligible" : "Not enabled")}</td><td>${button("Details", "contact-detail", r.id, "text-button")}${r.outreach_allowed ? button("Suppress", "suppress-contact", r.id, "text-button") : ""}</td></tr>`,
      ),
      "Your contacts stay intentional",
      "Add contacts you are authorised to approach and document the permission. No email addresses are scraped or seeded.",
    );
  else if (type === "campaigns")
    content = table(
      ["Campaign", "Audience", "Priority", "Daily cap", "State", "Actions"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.name)}</strong><div class="sub">${esc(r.goal)}</div></td><td>${esc(r.audience_kind)}<div class="sub">${esc(r.country || "All eligible countries")}</div></td><td>${priority(r.priority)}</td><td>${r.daily_limit}</td><td>${badge(r.status)}</td><td>${button(r.status === "active" ? "Pause" : "Activate", "campaign-toggle", r.id, "text-button")}</td></tr>`,
      ),
      "Start with a focused campaign",
      "Define an audience and goal. The outreach agent prepares individual drafts for eligible contacts, ordered by priority.",
    );
  else if (type === "briefs")
    content = table(
      ["Brief", "Audience", "Priority", "State", "Actions"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.title)}</strong><div class="sub">${r.evidence_ids.length} source records · ${esc(r.instructions)}</div></td><td>${esc(r.audience)}</td><td>${priority(r.priority)}</td><td>${badge(r.status)}</td><td>${button("Details", "brief-detail", r.id, "text-button")}</td></tr>`,
      ),
      "Create an evidence-led brief",
      "Accept useful evidence first, then write a brief. No article is generated or published without its source context.",
    );
  else if (type === "publications")
    content = table(
      ["Article", "Status", "Published", "Actions"],
      d.map(
        (r) =>
          `<tr><td><strong>${esc(r.title)}</strong><div class="sub">${esc(r.summary)}</div></td><td>${badge(r.status)}</td><td>${date(r.published_at)}</td><td><a href="${esc(state.overview.readiness.portal + "/insights/" + r.slug)}" target="_blank" rel="noopener">Read ↗</a>${r.status === "published" ? button("Withdraw", "withdraw", r.id, "text-button") : ""}</td></tr>`,
      ),
      "No published articles yet",
      "Approved drafts will appear on the portal insights page and here with their publication record.",
    );
  else if (type === "audit")
    content = table(
      ["Action", "Entity", "Recorded at"],
      d.map(
        (r) =>
          `<tr><td>${esc(r.event)}</td><td class="wrap">${esc(r.entity_id)}</td><td>${date(r.created_at)}</td></tr>`,
      ),
    );
  return (
    controls(
      type,
      tab === "finance"
        ? `<select id="finance-view" aria-label="Finance view"><option value="findings">Monitoring findings</option><option value="ledger" ${state.financeView === "ledger" ? "selected" : ""}>Recorded obligations</option></select>`
        : tab === "outreach"
          ? `<select id="outreach-view" aria-label="Outreach view"><option value="campaigns">Campaigns</option><option value="contacts" ${state.outreachTab === "contacts" ? "selected" : ""}>Contacts</option></select>`
          : tab === "content"
            ? `<select id="content-view" aria-label="Content view"><option value="briefs">Briefs</option><option value="publications" ${state.contentTab === "publications" ? "selected" : ""}>Publications</option></select>`
            : "",
    ) +
    (tab === "providers" ? `<section class="note"><h3>Coverage of discovered samples</h3><p>Missing cities have no collected sample. Counts are not a complete registry or disease coverage claim.</p>${(state.data?.coverage || []).map(c=>`<p>${esc(c.city)}: ${c.discovered} discovered · ${c.pending} pending · ${c.published} published · ${c.duplicates} duplicates · ${c.rejected} rejected</p>`).join("")}</section>` : "") + content +
    paginate()
  );
}
function collection() {
  return state.tab === "finance"
    ? state.financeView || "findings"
    : ["enquiries", "partners", "quality"].includes(state.tab)
      ? "findings"
      : state.tab === "outreach"
        ? state.outreachTab
        : state.tab === "content"
          ? state.contentTab
          : state.tab === "settings"
            ? "audit"
            : state.tab;
}
function settings() {
  const d = state.overview;
  return `<div class="settings-grid"><section class="panel"><div class="panel-header"><h2>System controls</h2></div><div class="panel-body"><form id="settings-form" class="form-grid"><label class="field wide checkbox-field"><input type="checkbox" name="paused" ${d.settings.paused ? "checked" : ""}><span>Pause all new runs and approved action dispatch</span></label><label class="field">Daily reserved model tokens<input type="number" min="0" max="1000000" name="model_tokens_per_day" value="${d.settings.model_tokens_per_day}" required></label><label class="field">Daily email cap<input type="number" min="0" max="200" name="emails_per_day" value="${d.settings.emails_per_day}" required></label><div class="wide"><button class="primary">Save controls</button></div></form><p class="muted text-xs top-gap">Budgets are global, transactional and reset by UTC day. The worker must also have email sending explicitly enabled. Each message still requires review.</p></div></section><section class="panel"><div class="panel-header"><h2>Worker health</h2></div><div class="panel-body">${d.workers.length ? d.workers.map((w) => `<div class="detail-section"><h3>${badge(!workerRecent(w) ? "paused" : "accepted", w.status)}</h3><p class="muted text-xs wrap">${esc(w.id)}</p><span class="text-xs">Heartbeat ${age(w.heartbeat_at)}</span></div>`).join("") : empty("No worker has connected", "Enable the Supabase schedule or start the worker container. Opening the dashboard does not start background work.")}</div></section></div><div class="panel-header top-gap"><h2>Administrator audit history</h2></div>${recordView()}`;
}
function render() {
  if (!state.overview || !$("#main")) return;
  let markup;
  if (state.tab === "overview") markup = overview();
  else if (state.tab === "agents") markup = agents();
  else {
    let actions =
      state.tab === "providers"
        ? button("Register map discovery", "provider-sources", "", "primary")+button("Add city or district","provider-area")+button("Import city centres","provider-batch")
        : state.tab === "sources"
        ? button("Official API sources", "default-sources") +
          button("+ Add source", "new-source", "", "primary")
        : state.tab === "finance"
          ? button("+ Record obligation", "new-ledger", "", "primary")
          : state.tab === "outreach"
            ? button("+ Add contact", "new-contact") +
              button("+ New campaign", "new-campaign", "", "primary")
            : state.tab === "content"
              ? button("+ Create brief", "new-brief", "", "primary")
              : "";
    markup =
      pageHeader(actions) +
      (state.tab === "settings"
        ? settings()
        : state.loading && !state.data
          ? `<div class="panel loading-state" role="status">Loading records…</div>`
          : state.loadError && !state.data
            ? `<div class="note" role="alert">${esc(state.loadError)} ${button("Try again", "refresh")}</div>`
            : recordView());
  }
  $("#main").innerHTML = markup;
  $("#status-filter")?.addEventListener("change", (e) => {
    state.filter = e.target.value;
    state.page = 0;
    void loadRecords();
  });
  for (const [selector, key] of [
    ["#outreach-view", "outreachTab"],
    ["#content-view", "contentTab"],
    ["#finance-view", "financeView"],
  ])
    $(selector)?.addEventListener("change", (e) => {
      state[key] = e.target.value;
      state.page = 0;
      state.filter = "";
      void loadRecords();
    });
  $("#settings-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await api("/api/settings", {
        paused: fd.has("paused"),
        model_tokens_per_day: Number(fd.get("model_tokens_per_day")),
        emails_per_day: Number(fd.get("emails_per_day")),
      });
      toast("System controls saved");
      await refresh();
    } catch (err) {
      toast(err.message,true);
    }
  });
}
async function loadRecords() {
  const request = ++recordRequest;
  const type = collection();
  state.loading = true;
  render();
  const agent = {
    finance: "finance",
    enquiries: "enquiries",
    partners: "partners",
    quality: "quality",
  }[state.tab];
  const url =
    "/api/records?" +
    new URLSearchParams({
      type,
      page: state.page,
      ...(state.filter ? { status: state.filter } : {}),
      ...(agent && type === "findings" ? { agent } : {}),
    });
  try {
    const data = await api(url);
    if (request !== recordRequest) return;
    state.data = data;
    state.loadError = "";
    state.loading = false;
    render();
  } catch (e) {
    if (request !== recordRequest) return;
    state.loading = false;
    state.loadError = e.message;
    render();
    toast(e.message, true);
  }
}
async function refresh() {
  try {
    state.overview = await api("/api/overview");
    if (!NAV.some((n) => n[0] === state.tab)) state.tab = "overview";
    if (!["overview", "agents"].includes(state.tab)) {
      const previous = state.data;
      state.data = previous || { records: [], count: 0 };
      await loadRecords();
    }
    shell();
  } catch (e) {
    if (!state.overview) showLogin();
    else toast(e.message,true);
  }
}
async function nav(tab) {
  if (!NAV.some((n) => n[0] === tab)) tab = "overview";
  state.tab = tab;
  state.page = 0;
  state.filter =
    tab === "actions"
      ? "proposed"
      : ["finance", "enquiries", "partners", "quality"].includes(tab)
        ? "open"
        : "";
  sidebarScroll = $(".sidebar nav")?.scrollTop ?? sidebarScroll;
  recordRequest++;
  state.data = null;
  state.loadError = "";
  state.loading = !["overview", "agents"].includes(tab);
  location.hash = tab;
  shell();
  $("#main")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" });
  if (state.loading) await loadRecords();
}
let runOutputs = [];
const current = (id) => [...(state.data?.records || []), ...runOutputs].find((r) => r.id === id);
function dialog(title, html, footer = "") {
  const d = $("#dialog"), stack=$("#toast");
  document.body.append(stack);
  d.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button data-action="close" aria-label="Close dialog">×</button></div><div class="dialog-body">${html}</div>${footer ? `<div class="dialog-foot">${footer}</div>` : ""}`;
  d.append(stack);
  d.onclose=()=>{if(!d.open)document.body.append(stack);};
  if (!d.open) d.showModal();
}
function field(name, label, type = "text", value = "", extra = "") {
  return `<label class="field ${type === "textarea" ? "wide" : ""}">${esc(label)}${type === "textarea" ? `<textarea name="${name}" ${extra}>${esc(value)}</textarea>` : `<input name="${name}" type="${type}" value="${esc(value)}" ${extra}>`}</label>`;
}
function select(name, label, options, value = "") {
  return `<label class="field">${label}<select name="${name}">${options
    .map((o) => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(v)}" ${value === v ? "selected" : ""}>${esc(l)}</option>`;
    })
    .join("")}</select></label>`;
}
function form(title, html, save, label = "Save") {
  modalSave = save;
  dialog(
    title,
    `<form id="modal-form" class="form-grid">${html}<p class="field wide login-error" id="modal-error" role="alert"></p><div class="wide"><button class="primary">${label}</button></div></form>`,
  );
  $("#modal-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = e.currentTarget.querySelector("button");
    b.disabled = true;
    const fd = new FormData(e.currentTarget);
    try {
      await modalSave(fd);
      $("#dialog").close();
      toast("Saved");
      await refresh();
    } catch (err) {
      toast(err.message,true);
      b.disabled = false;
    }
  });
}
const dataRows = (obj) =>
  `<dl class="detail-grid">${Object.entries(obj)
    .map(
      ([k, v]) =>
        `<dt>${esc({ full_name: "Name", preferred_language: "Preferred language", outreach_allowed: "Outreach permitted", suppressed_at: "Contact suppressed" }[k] || k.replaceAll("_", " "))}</dt><dd>${v == null ? "Not recorded" : typeof v === "boolean" ? (v ? "Yes" : "No") : typeof v === "object" ? json(v) : esc(v)}</dd>`,
    )
    .join("")}</dl>`;
async function detail(action, id) {
  const r = current(id);
  if (!r) return;
  if (action === "action-detail") {
    const response = await api(
      "/api/action-recipient?id=" + encodeURIComponent(r.id),
    );
    const draft = response.action || r;
    reviewedAction = draft;
    const p = draft.payload,
      recipient = response.recipient,
      review = response.review || {
        can_approve: false,
        message:
          "Current recipient checks are unavailable. Reopen this draft before approving.",
      };
    reviewedAction.review_basis_hash = review.basis_hash;
    const renewalEvidence = review.basis_hash
      ? `<section class="detail-section"><h3>Evidence covered by this review</h3><p class="muted">Approval covers the exact draft, destination and records below. A relevant change requires another review.</p>${dataRows({action_id:draft.id,review_state: review.renewal, changed_fields: (review.changes || []).join(", ") || "None", approval_expires: review.approval_expires_at ? date(review.approval_expires_at) : "24 hours after approval"})}<details><summary>Current records</summary>${dataRows(review.facts || {})}</details>${(review.linked || []).map(peer => `<details><summary>Linked action · ${esc(peer.id)}</summary>${dataRows(peer)}</details>`).join("")}${review.constraints?.length ? `<details><summary>Shared conditions</summary>${json(review.constraints)}</details>` : ""}</section>` : "";
    const labels = {
      case_reply: [
        "Reply to a patient",
        "Posts the text below to this patient's case conversation as a coordinator reply. It does not send an email. This is an administrative draft; a specialist must answer clinical questions.",
        "Approve case reply",
      ],
      portal_notification: [
        "Portal notification",
        "Creates a notification in the recipient's MedBridge account. It does not charge a payment or send an email.",
        "Approve notification",
      ],
      email: [
        "Outreach email",
        "Sends this exact email to the contact shown below after approval and the worker's permission checks.",
        "Approve email",
      ],
      content_publish: [
        "Publish an article",
        "Publishes this article on the portal's public care insights page after approval and a final source check.",
        "Approve publication",
      ],
    };
    const [title, explanation, approveLabel] = labels[draft.kind] || [
      "Review proposed action",
      "Check the full proposal before approving.",
      "Approve action",
    ];
    const routes = {
      care_team: "Care coordination",
      payment: "Payments",
      appointment: "Appointments",
      travel: "Travel & arrival",
      records: "Reports & records",
    };
    const context = {
      ...(recipient || {}),
      ...(p.routes
        ? { topics: p.routes.map((v) => routes[v] || v).join(", ") }
        : {}),
      ...(p.language ? { draft_language: p.language } : {}),
    };
    delete context.is_active;
    dialog(
      title,
      `<p class="prose review-explanation">${esc(explanation)}</p><div class="review-check ${review.can_approve ? "" : "blocked"}" role="status">${esc(review.message)}</div><section class="detail-section"><h3>${draft.kind === "content_publish" ? "Publication details" : "Recipient & destination"}</h3>${recipient || draft.kind === "content_publish" ? dataRows(context) : '<p class="muted">Recipient unavailable. This draft cannot be delivered.</p>'}${p.case_id ? portalLink({ entity_type: "case", entity_id: p.case_id }) : ""}</section>${response.question ? `<section class="detail-section"><h3>Patient’s question</h3><p class="prose">${esc(response.question)}</p></section>` : ""}<section class="detail-section"><h3>Exact proposed content</h3>${p.subject ? `<p><strong>${esc(p.subject)}</strong></p>` : ""}${p.title ? `<h3>${esc(p.title)}</h3>` : ""}<p class="prose draft-content">${esc(p.body)}</p>${p.citations?.length ? `<h3>Sources</h3><ul>${p.citations.map((c) => `<li>${esc(c.title || c.url)}</li>`).join("")}</ul>` : ""}</section><section class="detail-section"><h3>Review checks</h3><p>${draft.quality?.pass ? "Automated text checks passed. You must still verify the facts and suitability of this reply." : "Resolve the issues below before approving."}</p>${draft.quality?.issues?.length ? `<ul>${draft.quality.issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}${dataRows({ status: draft.status, prepared_by: draft.agent_id, created: date(draft.created_at), revision: draft.revision, priority: draft.priority + " / 100", reviewer: draft.reviewed_by ? "Reviewed by an administrator" : "Awaiting your review" })}</section><p id="review-error" class="login-error" role="alert"></p>`,
      (review.basis_hash ? button("Review history", "review-history", draft.id) + (["proposed", "approved", "stale"].includes(draft.status) ? button("Link related reviews", "link-reviews", draft.id) : "") + (["proposed","stale"].includes(draft.status) && ["email","content_publish"].includes(draft.kind) ? button("Queue replacement draft", "rebuild-review", draft.id) : "") : "") + (draft.status === "proposed"
        ? (review.can_refresh
            ? button("Refresh case draft", "refresh-action", draft.id)
            : "") +
            button("Edit draft", "edit-action", draft.id) +
            button("Reject draft", "reject-action", draft.id, "danger") +
            (review.can_approve
              ? button(approveLabel, "approve-action", draft.id, "primary")
              : "")
        : draft.status === "unknown"
          ? button("Record delivery outcome", "resolve-unknown", draft.id)
          : draft.status === "stale" ? button("Reopen for review", "reopen-review", draft.id) : ""),
    );
    if (renewalEvidence) $("#review-error").insertAdjacentHTML("beforebegin", renewalEvidence);
  } else if (action === "finding")
    dialog(
      r.title,
      `<p class="prose">${esc(r.detail)}</p>${dataRows({ state: r.state, priority: r.priority, first_seen: date(r.first_seen_at), last_seen: date(r.last_seen_at) })}<h3>Source evidence</h3>${json(r.evidence)}`,
      portalLink(r) + button("Mark resolved", "resolve-finding", r.id),
    );
  else if (action === "evidence-detail")
    dialog(
      "Review source evidence",
      `<h3>${esc(r.title)}</h3><p class="prose">${esc(r.excerpt)}</p><p><a href="${esc(r.url)}" target="_blank" rel="noopener">Open original source ↗</a></p>${json(r.metadata)}<div class="note">Acceptance means this record can support drafting. It does not verify hospital accreditation, clinical outcomes, provider prices or treatment eligibility.</div>`,
      button("Reject evidence", "reject-evidence", r.id, "danger") +
        button("Accept evidence", "accept-evidence", r.id, "primary"),
    );
  else
    dialog(
      r.name || r.title || r.reference || "Record details",
      dataRows(
        Object.fromEntries(
          Object.entries(r).filter(
            ([k]) => !["unsubscribe_token", "content_hash"].includes(k),
          ),
        ),
      ),
    );
}
async function handle(action, id) {
  if(action==="provider-batch"){
    form("Register Indian city centres",
      '<p>Enter up to 20 public locations, one per line, as City,latitude,longitude. Each location samples up to 25 results weekly. Never enter patient addresses.</p>'+
      field("locations","City centres","textarea","","required")+
      '<label class="field wide"><input required type="checkbox"> I reviewed the <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">licence</a> and sampling limits.</label>',
      async fd=>{
        const areas=String(fd.get("locations")).trim().split(/\r?\n/).map((line,i)=>{
          const parts=line.split(",").map(x=>x.trim());
          if(parts.length!==3||parts.some(x=>!x))throw Error("Check row "+(i+1));
          return {city:parts[0],lat:Number(parts[1]),lon:Number(parts[2])};
        });
        const result=await api("/api/providers/sources",{areas,reviewed:true});
        if(!result.added)throw Error("These centres are already registered.");
      },"Register sources");
    return;
  }
  if(action === "provider-area"){
    form("Add a map sample",
      '<p class="field wide">Use a public city centre. Never enter a patient address. Source research checks up to 25 facilities within 18 km weekly. Review each listing before publication.</p>'+
      field("city","City or district","text","","required minlength=2 maxlength=80")+
      field("lat","Latitude","number","","required step=any min=-90 max=90")+
      field("lon","Longitude","number","","required step=any min=-180 max=180")+
      '<label class="field wide"><input required type="checkbox"> I reviewed the <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap licence</a> and sampling limits.</label>',
      async fd=>{
        const result=await api("/api/providers/sources",{reviewed:true,area:{city:fd.get("city"),lat:Number(fd.get("lat")),lon:Number(fd.get("lon"))}});
        if(!result.added)throw Error("This map centre is already registered.");
      },"Register source");
    return;
  }
  if(action === "provider-sources") {
    if(!await confirmDecision("Register map discovery?", "Register 12 city samples from OpenStreetMap. Results require review and ODbL attribution; they do not establish full coverage.", "Register"))return;
    await api('/api/providers/sources',{reviewed:true});await refresh();toast("Sources registered. Queue Source research.");return;
  }
  if(action === "provider-review") {
    const r=current(id);if(!r)return;const p=r.record;
    if(r.status!=="pending"){dialog("Provider review",dataRows({state:r.status,note:r.review_note,source:p.source_url,target:r.target_id}));return;}
    form("Review provider",`<p class="field wide">${esc(p.attribution)} · ${esc(p.license)}. <a href="${esc(p.source_url)}" target="_blank" rel="noopener">Inspect source</a>. Verify the official identity and branch. Map practices cannot become individual doctors.</p>`+
      field("name","Provider name","text",p.name,"required")+field("city","Verified city","text",p.reported_city || p.discovery_city,"required")+
      select("kind","Catalogue type",[["hospital","Hospital"],["doctor","Individual doctor"]],p.kind==='doctor'?'doctor':'hospital')+
      field("official_url","Official profile URL (required to publish)","url",p.website || "","")+
      field("specialty","Doctor specialty","text","")+field("registration_reference","Doctor registration reference","text","")+
      field("qualifications","Verified qualifications","text","")+field("services","Verified services or diseases: one name | HTTPS source per line","textarea","")+field("target_id","Existing UUID (duplicate only)","text","")+
      select("decision","Decision",[["publish","Publish new listing"],["duplicate","Link duplicate"],["reject","Reject"]])+field("note","Evidence and branch review","textarea","",'required minlength="10"'),async fd=>{
        const b=Object.fromEntries(fd),decision=b.decision;delete b.decision;if(!b.target_id)delete b.target_id;
        const services=String(b.services || '').split('\n').filter(l=>l.trim()).map(l=>{const [name,...parts]=l.split('|');return {name:name.trim(),url:parts.join('|').trim()};});delete b.services;
        if(decision!=="reject" && !await confirmDecision("Confirm catalogue publication?","This saves your review and adds or links a public listing. Check its identity and branch.","Confirm"))throw Error("Publication cancelled");
        await api('/api/providers/review',{id:r.id,revision:r.revision,decision,review:b,services});
      },"Save review");return;
  }
  if (action === "close") {
    $("#dialog").close();
    return;
  }
  if (action === "menu") {
    $(".sidebar").classList.toggle("open");
    $(".menu-backdrop").classList.toggle("open");
    return;
  }
  if (action === "collapse-sidebar") {
    const collapsed = !document.body.classList.contains("sidebar-collapsed");
    localStorage.setItem(
      "medbridge-agent-sidebar",
      collapsed ? "collapsed" : "expanded",
    );
    setSidebarCollapsed(collapsed);
    return;
  }
  if (action === "nav-reviews") {
    await nav("actions");
    return;
  }
  if (action === "logout") {
    await api("/api/logout", {});
    showLogin();
    return;
  }
  if (action === "refresh") {
    await refresh();
    return;
  }
  if (action === "nav-jobs") {
    await nav("jobs");
    return;
  }
  if (action === "next" || action === "previous") {
    state.page += action === "next" ? 1 : -1;
    await loadRecords();
    return;
  }
  if (action === "configure-agent") {
    const d = state.overview,
      a = d.agents.find((r) => r.id === id);
    form(
      a.name,
      field(
        "interval",
        "Run every (minutes)",
        "number",
        Math.round((d.readiness.free_mode ? Math.max(21600, a.interval_seconds) : a.interval_seconds) / 60),
        'min="5" max="10080" required',
      ) +
        field(
          "priority",
          "Priority (1–100)",
          "number",
          a.priority,
          'min="1" max="100" required',
        ) +
        select(
          "enabled",
          "State",
          [
            ["true", "Enabled"],
            ["false", "Paused"],
          ],
          String(a.enabled),
        ),
      (fd) =>
        api("/api/agents", {
          id,
          enabled: fd.get("enabled") === "true",
          interval_seconds: Number(fd.get("interval")) * 60,
          priority: Number(fd.get("priority")),
        }),
    );
    return;
  }
  if (action === "run-agent") {
    await api("/api/run", { agent_id: id });
    toast(state.overview.readiness.free_mode ? "Run queued for the next scheduled slice (up to 30 minutes)" : "Run queued for the worker");
    await refresh();
    return;
  }
  if (action === "job") {
    const d = await api("/api/job?id=" + encodeURIComponent(id));
    runOutputs = d.outputs || [];
    dialog(
      "Run · " + d.job.agent_id,
      `${dataRows({ state: d.job.status, started: date(d.job.started_at || d.job.created_at), issue: d.job.error_code || "None" })}<section class="detail-section"><h3>What this run produced</h3><p class="prose">${esc(d.outcome?.message || "Open the agent workspace to review its results.")}</p>${d.outcome?.metrics?.length ? dataRows(Object.fromEntries(d.outcome.metrics)) : ""}${d.outcome?.destination ? `<button data-nav="${esc(d.outcome.destination[0])}" data-action="close">${esc(d.outcome.destination[1])}</button>` : ""}</section><section class="detail-section"><h3>Prepared drafts</h3>${d.outputs?.length ? d.outputs.map(o => `<p>${button(o.title, "action-detail", o.id, "text-button")} ${badge(o.status)}</p>`).join("") : '<p>No new drafts were created by this run.</p>'}</section><section class="detail-section"><h3>Findings and collected evidence</h3>${(d.results || []).map(r=>`<article><h4>${esc(r.title)}</h4><p>${esc(r.detail)}</p>${r.source_url ? `<a href="${esc(r.source_url)}" target="_blank" rel="noopener">Read source</a>` : ""}</article>`).join("") || "<p>No linked findings or evidence for this run. Older runs predate output linking.</p>"}</section><section class="detail-section"><h3>Provider discoveries</h3>${(d.candidates || []).map(r=>`<p>${esc(r.record.name)} · ${esc(r.record.discovery_city)} · ${esc(r.status)}</p>`).join("") || "<p>No new provider candidates linked to this run.</p>"}</section><details class="detail-section"><summary>Technical diagnostics</summary><ol class="timeline top-gap">${d.events.map(e => `<li><small>${date(e.created_at)}</small><p>${esc(e.message)}</p></li>`).join("")}</ol><h3>Saved progress</h3>${json(d.job.checkpoint)}</details>`,
    );
    return;
  }
  if (["retry-job", "cancel-job"].includes(action)) {
    if (
      action === "cancel-job" &&
      !(await confirmDecision(
        "Cancel this run?",
        "This queued run will not execute. Its history will be retained.",
        "Cancel run",
      ))
    )
      return;
    await api("/api/jobs", {
      id,
      action: action === "retry-job" ? "retry" : "cancel",
    });
    toast("Run updated");
    await refresh();
    return;
  }
  if (
    [
      "action-detail",
      "finding",
      "source-detail",
      "contact-detail",
      "ledger-detail",
      "evidence-detail",
      "brief-detail",
    ].includes(action)
  ) {
    await detail(action, id);
    return;
  }
  if (action === "review-history") {
    const response = await api("/api/review-history?id=" + encodeURIComponent(id));
    dialog("Review history", (response.records || []).map(record => `<section class="detail-section">${dataRows(record)}</section>`).join("") || '<p>No decisions recorded yet.</p>', "");
    return;
  }
  if (action === "link-reviews") {
    const r = reviewedAction?.id === id ? reviewedAction : current(id);
    form("Link related reviews", '<p class="prose">Use this when several drafts depend on the same decision. Changes to any linked draft or its evidence renew the linked reviews. Leave the IDs empty to remove direct links. Existing approvals will need review again.</p>' + field("related", "Related action IDs (comma separated)", "textarea", "") + field("reason", "Why must these actions be reviewed together?", "textarea", "", 'required minlength="10" maxlength="1000"') + field("ceiling", "Combined estimate ceiling in USD (optional)", "number", "", 'min="0" step="0.01"') + '<p class="muted">For a ceiling, each selected draft must have a hospital estimate. The sum counts one estimate per draft; use distinct estimates. This checks a condition and does not reserve or move money.</p>', fd => {
      const related=[...new Set(String(fd.get("related") || "").split(/[\s,]+/).filter(Boolean))];
      const ceiling=String(fd.get("ceiling") || "");
      return api("/api/review-links", {id,revision:r.revision,related_ids:related,reason:fd.get("reason"),predicate:ceiling?{op:"sum_lte",keys:[...new Set([id,...related])].map(id=>"quote_total:"+id),limit:Number(ceiling)}:null});
    });
    return;
  }
  if (action === "rebuild-review") {
    const r = reviewedAction?.id === id ? reviewedAction : current(id);
    if (!await confirmDecision("Prepare a replacement draft?", "This rejects the current draft and queues fresh generation from the current sources, using the configured model budget. The replacement needs its own review and links; nothing is sent or published.", "Queue replacement")) return;
    await api("/api/actions", {id,revision:r.revision,action:"rebuild"});
    $("#dialog").close();await refresh();toast("Replacement queued. Review it when the worker finishes.");return;
  }
  if (action === "reopen-review") {
    const r = reviewedAction?.id === id ? reviewedAction : current(id);
    if (!await confirmDecision("Reopen this draft?", "Its previous approval will remain in the history. Review the current evidence before approving again.", "Reopen draft")) return;
    await api("/api/actions", {id, revision:r.revision, action:"reopen"});
    await detail("action-detail", id);
    return;
  }
  if (action === "edit-action") {
    const r = reviewedAction?.id === id ? reviewedAction : current(id);
    form(
      "Edit proposed draft",
      field(
        "body",
        "Message / article",
        "textarea",
        r.payload.body,
        'required maxlength="14000"',
      ) +
        (r.kind === "case_reply"
          ? field(
              "language",
              "Language of the edited text (translate before confirming)",
              "text",
              r.payload.language,
              'required maxlength="50"',
            )
          : "") +
        (r.payload.subject
          ? field(
              "subject",
              "Email subject",
              "text",
              r.payload.subject,
              'required maxlength="160"',
            )
          : "") +
        (r.kind === "content_publish"
          ? field(
              "title",
              "Article title",
              "text",
              r.payload.title,
              'required maxlength="160"',
            ) +
            field(
              "summary",
              "Article summary",
              "textarea",
              r.payload.summary,
              'required maxlength="300"',
            )
          : ""),
      (fd) =>
        api("/api/actions", {
          id,
          action: "edit",
          revision: r.revision,
          edit: Object.fromEntries(fd),
        }),
    );
    return;
  }
  if (action === "refresh-action") {
    const r = reviewedAction?.id === id ? reviewedAction : current(id);
    if (
      !(await confirmDecision(
        "Refresh this draft?",
        "This replaces the draft text, including manual edits, using the current case records. You will review the new version before approving it.",
        "Refresh draft",
        false,
      ))
    )
      return;
    await api("/api/actions", { id, revision: r.revision, action: "refresh" });
    const context = await api(
      "/api/action-recipient?id=" + encodeURIComponent(id),
    );
    if (context.action)
      state.data.records = state.data.records.map((x) =>
        x.id === id ? context.action : x,
      );
    toast("Draft refreshed. Review the new text before approving.");
    await detail("action-detail", id);
    return;
  }
  if (action === "approve-action" || action === "reject-action") {
    const r = reviewedAction?.id === id ? reviewedAction : current(id),
      approving = action === "approve-action";
    if (
      !(await confirmDecision(
        approving ? "Approve this exact draft?" : "Reject this draft?",
        approving
          ? "The worker may deliver or publish this version after a final check. Confirm that the recipient, content and destination shown in your review are correct."
          : "This draft will not be delivered. Its review history will be retained.",
        approving ? "Confirm approval" : "Reject draft",
        !approving,
      ))
    )
      return;
    try {
      await api("/api/actions", {
        id,
        revision: r.revision,
        action: approving ? "approve" : "reject",
        ...(approving && r.review_basis_hash ? {review_basis_hash:r.review_basis_hash} : {}),
      });
    } catch (error) {
      if (error.status === 409) await detail("action-detail", id);
      if ($("#review-error")) $("#review-error").textContent = error.message;
      throw error;
    }
    $("#dialog").close();
    toast(
      approving
        ? "Approved; the worker will recheck and execute it"
        : "Draft rejected",
    );
    await refresh();
    return;
  }
  if (action === "resolve-unknown") {
    form(
      "Reconcile uncertain email delivery",
      select("outcome", "What does the email provider show?", [
        ["delivered", "Accepted/delivered"],
        ["not_delivered", "Not delivered"],
      ]) +
        field(
          "note",
          "Evidence from the email provider",
          "textarea",
          "",
          'required minlength="20" maxlength="1000"',
        ),
      (fd) =>
        api("/api/actions", {
          id,
          action: "resolve_unknown",
          ...Object.fromEntries(fd),
        }),
    );
    return;
  }
  if (action === "resolve-finding") {
    await api("/api/findings", { id, state: "resolved" });
    $("#dialog").close();
    toast("Finding marked resolved");
    await refresh();
    return;
  }
  if (action === "accept-evidence" || action === "reject-evidence") {
    if (
      action === "reject-evidence" &&
      !(await confirmDecision(
        "Reject this evidence?",
        "Agents will no longer use this record in new drafts. Existing drafts will be checked again before publication.",
        "Reject evidence",
      ))
    )
      return;
    await api("/api/evidence", {
      id,
      status: action === "accept-evidence" ? "accepted" : "rejected",
    });
    $("#dialog").close();
    toast("Evidence review saved");
    await refresh();
    return;
  }
  if (action === "source-toggle") {
    const r = current(id);
    if (
      r.enabled &&
      !(await confirmDecision(
        "Pause this source?",
        "Scheduled collection will skip this source until you enable it again. Existing evidence is retained.",
        "Pause source",
      ))
    )
      return;
    await api("/api/sources", { id, action: "toggle", enabled: !r.enabled });
    await refresh();
    return;
  }
  if (action === "default-sources") {
    form(
      "Review official API connectors",
      `<div class="field wide"><p>These connectors make a few bounded requests each day and store metadata with source links.</p><ul><li><a href="https://europepmc.org/RestfulWebService" target="_blank" rel="noopener">Europe PMC API</a> · bibliography only, no full articles</li><li><a href="https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation" target="_blank" rel="noopener">World Bank Indicators API</a> · attributed country/year indicators</li><li><a href="https://clinicaltrials.gov/data-api/about-api" target="_blank" rel="noopener">ClinicalTrials.gov API</a> · study registry metadata, no endorsement</li></ul><label class="checkbox-field"><input type="checkbox" name="reviewed" required>I reviewed the access/reuse references and approve these request limits.</label></div>`,
      (fd) => api("/api/sources/defaults", { reviewed: fd.has("reviewed") }),
      "Register reviewed sources",
    );
    return;
  }
  if (action === "new-source") {
    form(
      "Register a permitted source",
      field(
        "name",
        "Source name",
        "text",
        "",
        'required minlength="3" maxlength="160"',
      ) +
        select("kind", "Connector", [
          "html",
          "europe_pmc",
          "world_bank",
          "clinical_trials",
          "official_providers",
        ]) +
        field("city", "City (provider sources)", "text", "") +
        field("url", "Source URL", "url", "", "required") +
        field(
          "permission_url",
          "Permission / terms URL",
          "url",
          "",
          "required",
        ) +
        field(
          "permission_note",
          "What permits this collection and reuse?",
          "textarea",
          "",
          'required minlength="20" maxlength="1000"',
        ) +
        field(
          "interval_seconds",
          "Interval (seconds)",
          "number",
          21600,
          'min="3600" max="604800" required',
        ) +
        field(
          "requests_per_day",
          "Daily request cap",
          "number",
          4,
          'min="1" max="24" required',
        ) +
        field(
          "selector",
          "HTML content selector (HTML only)",
          "text",
          "main article",
          'maxlength="120"',
        ) +
        `<p class="field wide">The hostname must also be in the server's allowlist. HTML collection additionally checks robots.txt and never follows redirects.</p>`,
      (fd) => {
        const b = Object.fromEntries(fd);
        return api("/api/sources", {
          ...b,
          interval_seconds: Number(b.interval_seconds),
          requests_per_day: Number(b.requests_per_day),
          terms_reviewed_at: new Date().toISOString(),
          config: { selector: b.selector, max_items: 10, ...(b.city ? {city:b.city}: {}) },
        });
      },
    );
    return;
  }
  if (action === "new-contact") {
    form(
      "Add an outreach contact",
      field("name", "Contact name", "text", "", 'required maxlength="120"') +
        field(
          "organization",
          "Organisation",
          "text",
          "",
          'required maxlength="160"',
        ) +
        field("email", "Business email", "email", "", "required") +
        select("kind", "Audience", [
          "ngo",
          "hospital",
          "travel",
          "service",
          "media",
          "other",
        ]) +
        field("country", "Country", "text", "", 'required maxlength="100"') +
        field(
          "language",
          "Draft language",
          "text",
          "English",
          'required maxlength="50"',
        ) +
        field(
          "permission_reference",
          "Permission / relationship reference",
          "textarea",
          "",
          'required minlength="10" maxlength="1000"',
        ) +
        `<label class="field wide checkbox-field"><input type="checkbox" name="outreach_allowed">This contact may receive relevant outreach. I have recorded the basis above.</label>`,
      (fd) =>
        api("/api/contacts", {
          ...Object.fromEntries(fd),
          outreach_allowed: fd.has("outreach_allowed"),
        }),
    );
    return;
  }
  if (action === "suppress-contact") {
    if (
      !(await confirmDecision(
        "Suppress this contact?",
        "This contact will no longer receive outreach, including from already approved drafts.",
        "Suppress contact",
      ))
    )
      return;
    await api("/api/contacts", { id, action: "suppress" });
    await refresh();
    return;
  }
  if (action === "new-campaign") {
    form(
      "Create a focused campaign",
      field("name", "Campaign name", "text", "", 'required maxlength="160"') +
        select("audience_kind", "Audience", [
          "ngo",
          "hospital",
          "travel",
          "service",
          "media",
          "other",
        ]) +
        field(
          "country",
          "Country filter (optional)",
          "text",
          "",
          'maxlength="100"',
        ) +
        field(
          "priority",
          "Priority",
          "number",
          50,
          'min="1" max="100" required',
        ) +
        field(
          "daily_limit",
          "Daily email cap",
          "number",
          5,
          'min="1" max="50" required',
        ) +
        field(
          "goal",
          "Campaign goal and verified offer",
          "textarea",
          "",
          'required minlength="20" maxlength="2000"',
        ),
      (fd) => {
        const b = Object.fromEntries(fd);
        return api("/api/campaigns", {
          ...b,
          country: b.country || null,
          priority: Number(b.priority),
          daily_limit: Number(b.daily_limit),
          status: "draft",
        });
      },
    );
    return;
  }
  if (action === "campaign-toggle") {
    const r = current(id);
    if (
      !(await confirmDecision(
        r.status === "active"
          ? "Pause this campaign?"
          : "Activate this campaign?",
        r.status === "active"
          ? "The worker will stop preparing and sending messages for this campaign."
          : "The worker may prepare personalised drafts for permitted contacts. Each draft still requires your approval.",
        r.status === "active" ? "Pause campaign" : "Activate campaign",
        r.status === "active",
      ))
    )
      return;
    await api("/api/campaigns", {
      id,
      status: r.status === "active" ? "paused" : "active",
    });
    await refresh();
    return;
  }
  if (action === "new-brief") {
    const evidence = (await api("/api/records?type=evidence&status=accepted"))
      .records;
    form(
      "Create an evidence-led brief",
      field(
        "title",
        "Working title",
        "text",
        "",
        'required minlength="5" maxlength="160"',
      ) +
        field(
          "audience",
          "Audience",
          "text",
          "Patients planning care",
          'required maxlength="200"',
        ) +
        field(
          "priority",
          "Priority",
          "number",
          50,
          'min="1" max="100" required',
        ) +
        field(
          "instructions",
          "Purpose and scope",
          "textarea",
          "",
          'required minlength="20" maxlength="2000"',
        ) +
        `<div class="field wide"><span>Select 1–8 accepted evidence records</span><div class="check-stack">${evidence.length ? evidence.map((e) => `<label><input type="checkbox" name="evidence_ids" value="${esc(e.id)}">${esc(e.title)}</label>`).join("") : "Accept source evidence in the library first."}</div></div>`,
      (fd) =>
        api("/api/briefs", {
          title: fd.get("title"),
          audience: fd.get("audience"),
          instructions: fd.get("instructions"),
          priority: Number(fd.get("priority")),
          evidence_ids: fd.getAll("evidence_ids"),
        }),
    );
    return;
  }
  if (action === "withdraw") {
    form(
      "Withdraw this article",
      `<p class="field wide">This removes the article from the public insights page. Its reviewed draft and audit record remain available.</p>`,
      () => api("/api/publications", { id }),
      "Withdraw article",
    );
    return;
  }
  if (action === "new-ledger") {
    form(
      "Record an agreed obligation",
      `<div class="field wide"><label>Find a portal counterparty<input id="user-query" placeholder="Name or email · at least 3 characters" autocomplete="off"></label><div id="user-results" class="user-search-results"></div><div id="user-selected" class="user-search-selection" hidden></div><input name="counterparty_id" type="hidden" id="counterparty-id"></div>` +
        select("direction", "Direction", [
          ["receivable", "Money owed to MedBridge / provider"],
          ["payable", "Money owed to partner / supplier"],
        ]) +
        field(
          "reference",
          "Invoice / obligation reference",
          "text",
          "",
          'required maxlength="100"',
        ) +
        field(
          "amount_minor",
          "Amount in minor units (INR/USD: 100 = 1.00; JPY: 1 = 1)",
          "number",
          "",
          'min="1" step="1" required',
        ) +
        field(
          "currency",
          "Currency code",
          "text",
          "INR",
          'required pattern="[A-Z]{3}" maxlength="3"',
        ) +
        field(
          "due_at",
          "Due date and time in your local timezone",
          "datetime-local",
          "",
          "required",
        ) +
        field("case_id", "Case ID (optional)", "text", "", 'maxlength="36"') +
        field(
          "description",
          "What has been agreed?",
          "textarea",
          "",
          'required minlength="10" maxlength="1000"',
        ) +
        field(
          "evidence_reference",
          "Evidence: invoice or agreement reference",
          "textarea",
          "",
          'required minlength="10" maxlength="1000"',
        ),
      (fd) => {
        const b = Object.fromEntries(fd);
        return api("/api/ledger", {
          ...b,
          case_id: b.case_id || null,
          amount_minor: Number(b.amount_minor),
          due_at: new Date(b.due_at).toISOString(),
        });
      },
    );
    let timer;
    $("#user-query").addEventListener("input", (e) => {
      clearTimeout(timer);
      const q = e.target.value;
      timer = setTimeout(async () => {
        try {
          const data = await api("/api/users?q=" + encodeURIComponent(q));
          $("#user-results").innerHTML = data.users
            .map(
              (u) =>
                `<button type="button" data-user-id="${esc(u.id)}" data-user-label="${esc(u.full_name + " · " + u.email + " · " + u.role)}">${esc(u.full_name)} · ${esc(u.email)} <small>${esc(u.role)}</small></button>`,
            )
            .join("");
        } catch (err) {
          toast(err.message,true);
        }
      }, 400);
    });
    return;
  }
  if (action === "ledger-paid") {
    form(
      "Reconcile recorded obligation",
      select("status", "Decision", [
        ["paid", "Payment / settlement confirmed"],
        ["cancelled", "Cancelled / not owed"],
      ]) +
        field(
          "note",
          "Evidence reference for this decision",
          "textarea",
          "",
          'required minlength="10" maxlength="1000"',
        ),
      (fd) => api("/api/ledger", { id, ...Object.fromEntries(fd) }),
      "Record decision",
    );
    return;
  }
}
document.addEventListener("click", async (e) => {
  const n = e.target.closest("[data-nav]");
  if (n) {
    if ($("#dialog").open) $("#dialog").close();
    await nav(n.dataset.nav);
    return;
  }
  const user = e.target.closest("[data-user-id]");
  if (user) {
    $("#counterparty-id").value = user.dataset.userId;
    $("#user-selected").hidden = false;
    $("#user-selected").textContent = user.dataset.userLabel;
    $("#user-results").innerHTML = "";
    return;
  }
  const b = e.target.closest("[data-action]");
  if (!b) return;
  try {
    if (b.disabled) return;
    b.disabled = true;
    try {
      await handle(b.dataset.action, b.dataset.id);
    } finally {
      if (b.isConnected) b.disabled = false;
    }
  } catch (err) {
    toast(err.message, true);
  }
});
window.addEventListener("hashchange", () => {
  const tab = location.hash.slice(1);
  if (state.overview && state.tab !== tab) void nav(tab);
});
const uiLanguages="en ar bn de es fr ha hi ig ky pt ru sv sw uz yo".split(" ");
const chosen=document.cookie.match(/(?:^|; *)medbridge_language=([a-z]{2})/)?.[1];
const uiLanguage=uiLanguages.includes(chosen)?chosen:"en";
function languageMenu(){
 return '<select id="ops-language" aria-label="Language">'+uiLanguages.map(c=>'<option value="'+c+'" '+(c===uiLanguage?'selected':'')+'>'+new Intl.DisplayNames([c],{type:"language"}).of(c)+'</option>').join("")+'</select>';
}
document.addEventListener("change",e=>{
 if(e.target.id!=="ops-language"||!uiLanguages.includes(e.target.value))return;
 document.cookie="medbridge_language="+e.target.value+";path=/;max-age=31536000;SameSite=Lax";
 location.reload();
});
async function startLocalisation(){
 if(uiLanguage==="en")return;
 const response=await fetch("/assets/ui-"+uiLanguage+".json");
 if(!response.ok)return;
 const dict=await response.json();
 document.documentElement.lang=uiLanguage;
 document.documentElement.dir=uiLanguage==="ar"?"rtl":"ltr";
 const translate=node=>{
   if(node.nodeType===3){
     const key=node.data.trim();
     if(Object.hasOwn(dict,key)&&node.parentElement?.closest("button,label,nav,summary,th,h1,h2,h3,.toast-message,.eyebrow,.title,.sidebar-heading,.account-menu a,.dialog-head,.dialog-foot,.empty,.subheading")){
       node.data=node.data.replace(key,()=>dict[key]);
     }
   }else if(node.nodeType===1){
     if(node.matches("input,textarea,button,a,select"))for(const attr of ["placeholder","aria-label"]){
       const key=node.getAttribute(attr);
       if(key&&Object.hasOwn(dict,key))node.setAttribute(attr,dict[key]);
     }
     if(!node.matches("textarea,pre,code,script,style,option"))node.childNodes.forEach(translate);
   }
 };
 translate(document.body);
 new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(translate))).observe(document.body,{childList:true,subtree:true});
}
void startLocalisation().catch(()=>{});
void refresh();
setInterval(async () => {
  if (!state.overview || document.hidden || $("#dialog").open || polling)
    return;
  polling = true;
  try {
    state.overview = await api("/api/overview");
    if (["overview", "agents"].includes(state.tab)) render();
    else if (!$("#settings-form")) await loadRecords();
    const live = state.overview.workers.some(workerRecent);
    const label = $(".live");
    if (label)
      label.innerHTML = `<i class="dot ${live && !state.overview.settings.paused ? "" : "off"}"></i>${workerLabel(state.overview, live)}`;
  } catch {
  } finally {
    polling = false;
  }
}, 60000);
