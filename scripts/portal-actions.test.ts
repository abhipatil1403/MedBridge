import assert from "node:assert/strict";
import { test } from "node:test";
import {
  portalActionFromHash,
  caseIdFromPath,
  openPortalAction,
  clearPortalActionHash,
} from "../src/lib/portal-actions";
import { canOpenWorkspace } from "../src/lib/auth-navigation";

test("legacy and direct links identify the correct workflow", () => {
  assert.equal(portalActionFromHash("#ai-assistant"), "assistant");
  assert.equal(portalActionFromHash("#care-assistant"), "assistant");
  assert.equal(portalActionFromHash("#new-inquiry"), "inquiry");
  assert.equal(portalActionFromHash("#request-quote"), "inquiry");
  assert.equal(portalActionFromHash("#packages"), null);
});
test("assistant context comes only from a valid patient case path", () => {
  const id = "00000000-0000-0000-0000-000000000001";
  assert.equal(caseIdFromPath("/patient/cases/" + id), id);
  assert.equal(caseIdFromPath("/ops/cases/" + id), undefined);
  assert.equal(caseIdFromPath("/patient/cases/not-a-case"), undefined);
});
test("portal buttons publish the receiver's event with the correct intent", () => {
  const target = new EventTarget();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: target,
  });
  try {
    let assistant: unknown, inquiry: unknown;
    target.addEventListener("open_medbridge_ai", (event) => {
      assistant = (event as CustomEvent).detail;
    });
    target.addEventListener("open_quote_modal", (event) => {
      inquiry = (event as CustomEvent).detail;
    });
    openPortalAction("assistant", {
      prompt: "Find hospitals",
      caseId: "case-id",
    });
    openPortalAction("inquiry");
    assert.deepEqual(assistant, {
      prompt: "Find hospitals",
      caseId: "case-id",
    });
    assert.deepEqual(inquiry, { intent: "inquiry" });
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
test("consuming a deep link preserves router history state and permits reopening it", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const state = { tree: "existing-router-state" };
  let args: unknown[] = [];
  const location = {
    hash: "#ai-assistant",
    pathname: "/patient/cases",
    search: "?view=all",
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      location,
      history: {
        state,
        replaceState: (...values: unknown[]) => {
          args = values;
        },
      },
    },
  });
  try {
    clearPortalActionHash();
    assert.deepEqual(args, [state, "", "/patient/cases?view=all"]);
    location.hash = "#packages";
    args = [];
    clearPortalActionHash();
    assert.deepEqual(args, []);
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
test("all six roles see working workspace links, without links that bounce back", () => {
  for (const [role, path] of [
    ["patient", "/patient/cases"],
    ["coordinator", "/ops/cases"],
    ["provider_owner", "/provider"],
    ["compliance_reviewer", "/compliance"],
    ["local_partner", "/partner"],
    ["admin", "/admin"],
  ]) {
    assert.equal(canOpenWorkspace(role, path), true);
    assert.equal(canOpenWorkspace(role, "/hospitals"), true);
  }
  assert.equal(canOpenWorkspace("provider_owner", "/ops/cases"), false);
  assert.equal(canOpenWorkspace("compliance_reviewer", "/admin"), false);
  assert.equal(canOpenWorkspace("admin", "/ops/cases"), true);
  assert.equal(canOpenWorkspace("case_manager", "/ops/copilot"), true);
});
