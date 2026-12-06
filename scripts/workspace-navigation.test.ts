import assert from "node:assert/strict";
import { test } from "node:test";
import {
  workspaceHref,
  navIsActive,
  WORKSPACE_ROOTS,
  localTabDestination,
  workspaceAccountHref,
} from "../src/lib/workspace-navigation";

test("loaded workspace tabs switch locally while data filters and destinations navigate", () => {
  assert.equal(localTabDestination("https://medbridge.test/admin?tab=partners", "/admin"), "/admin");
  assert.equal(
    localTabDestination(
      "https://medbridge.test/provider?tab=rfps",
      "/provider?tab=doctors",
    ),
    "/provider?tab=doctors",
  );
  assert.equal(
    localTabDestination(
      "https://medbridge.test/admin/providers?hospital=a&tab=rfps",
      "/admin/providers?tab=doctors&hospital=a",
    ),
    "/admin/providers?tab=doctors&hospital=a",
  );
  for (const destination of [
    "/admin/providers?hospital=b&tab=doctors",
    "/admin/providers?tab=doctors",
    "https://other.test/admin/providers?hospital=a&tab=doctors",
    "/admin/accounts",
    "/admin/providers?hospital=a&tab=doctors#other",
  ]) {
    assert.equal(
      localTabDestination(
        "https://medbridge.test/admin/providers?hospital=a&tab=rfps",
        destination,
      ),
      null,
    );
  }
  assert.equal(
    localTabDestination(
      "https://medbridge.test/hospitals",
      "/hospitals?tab=map",
    ),
    null,
  );
});

test("account and security links resolve from shared screens for every role", () => {
  const roles = {
    admin: "admin",
    doctor: "provider",
    provider_owner: "provider",
    patient: "patient",
    family_co_decider: "patient",
    coordinator: "ops",
    case_manager: "ops",
    compliance_reviewer: "compliance",
    local_partner: "partner",
  };
  for (const [role, root] of Object.entries(roles)) {
    assert.equal(
      workspaceAccountHref("/workspace/support", role),
      `/${root}/tools/profile`,
    );
    assert.equal(
      workspaceAccountHref("/profile/security", role, true),
      `/${root}/tools/security`,
    );
    assert.equal(
      workspaceHref(`/${root}`, "/profile/security"),
      `/${root}/tools/security`,
    );
    assert.equal(
      workspaceHref(`/${root}`, "/profile/reports"),
      "/profile/reports",
    );
    assert.equal(
      workspaceHref(`/${root}`, `/${root}/tools/profile`),
      `/${root}/tools/profile`,
    );
  }
  // An admin viewing a delegated workspace keeps that workspace's navigation.
  assert.equal(
    workspaceAccountHref("/ops/cases", "admin"),
    "/ops/tools/profile",
  );
});

test("shared tools and detail links stay inside all six workspaces", () => {
  for (const role of WORKSPACE_ROOTS) {
    assert.equal(
      workspaceHref(`/${role}`, "/hospitals?city=Delhi#results"),
      `/${role}/tools/hospitals?city=Delhi#results`,
    );
    assert.equal(
      workspaceHref(`/${role}/tools/hospitals`, "/hospital/actual-hospital"),
      `/${role}/tools/hospitals/actual-hospital`,
    );
    assert.equal(
      workspaceHref(`/${role}/tools/doctors`, "/doctor/actual-specialist"),
      `/${role}/tools/doctors/actual-specialist`,
    );
    assert.equal(
      workspaceHref(`/${role}`, "/profile"),
      `/${role}/tools/profile`,
    );
  }
});

test("admin cases, reviews, intake and transport retain admin routes and detail context", () => {
  assert.equal(workspaceHref("/admin", "/ops/cases"), "/admin/operations");
  assert.equal(
    workspaceHref("/admin/operations", "/ops/cases/case-id?tab=messages"),
    "/admin/operations/case-id?tab=messages",
  );
  assert.equal(
    workspaceHref("/admin", "/compliance?tab=outcomes"),
    "/admin/reviews?tab=outcomes",
  );
  assert.equal(workspaceHref("/admin", "/partner"), "/admin/transport");
  assert.equal(workspaceHref("/admin", "/ops/copilot"), "/admin/intake");
});

test("public links, external links and existing scoped routes keep their original destination", () => {
  for (const href of [
    "/hospitals",
    "/doctor/surgeon",
    "/login",
    "https://hospital.example/report",
    "//hospital.example",
    "#documents",
  ]) {
    assert.equal(workspaceHref("/hospitals", href), href);
  }
  assert.equal(
    workspaceHref("/patient/cases", "/patient/tools/hospitals"),
    "/patient/tools/hospitals",
  );
  assert.equal(
    workspaceHref("/provider", "/api/vault/download"),
    "/api/vault/download",
  );
  assert.equal(
    workspaceHref("/patient/cases", "/portal/visa"),
    "/patient/tools/visa",
  );
});

test("only the selected provider section is active and case detail keeps its parent active", () => {
  assert.equal(
    navIsActive("/provider", "tab=doctors", "/provider?tab=doctors"),
    true,
  );
  assert.equal(
    navIsActive("/provider", "tab=doctors", "/provider?tab=visa"),
    false,
  );
  assert.equal(navIsActive("/ops/cases/id", "", "/ops/cases"), true);
  assert.equal(
    navIsActive("/provider/tools/hospitals", "", "/provider?tab=doctors"),
    false,
  );
});
