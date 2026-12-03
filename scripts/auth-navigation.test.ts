import { test } from "node:test";
import assert from "node:assert/strict";
import { loginDestination } from "../src/lib/auth-navigation";

test("a patient resumes their requested case after sign-in", () => {
  assert.equal(
    loginDestination("patient", "/patient/cases/123?tab=documents"),
    "/patient/cases/123?tab=documents",
  );
});
test("credentials cannot redirect to an external origin or another role's workspace", () => {
  for (const next of [
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "/admin",
    "/ops/cases",
    "/login",
    "/api/auth/logout",
    "/constructor",
    "/toString",
    "/patient/\nredirect",
  ]) {
    assert.equal(loginDestination("patient", next), "/patient/cases", next);
  }
});
test("staff sign-in returns to the workspace owned by their database role", () => {
  assert.equal(loginDestination("case_manager"), "/ops/cases");
  assert.equal(loginDestination("provider_owner"), "/provider");
  assert.equal(loginDestination("compliance_reviewer"), "/compliance");
  assert.equal(loginDestination("local_partner"), "/partner");
});
test("normalization cannot turn a requested URL into an unauthorized workspace", () => {
  assert.equal(
    loginDestination("patient", "/patient/../admin"),
    "/patient/cases",
  );
  assert.equal(
    loginDestination("patient", "/patient/../../login"),
    "/patient/cases",
  );
});
test("an administrator may resume an authorized workbench and everyone may open their profile", () => {
  assert.equal(
    loginDestination("admin", "/ops/cases?view=board"),
    "/ops/cases?view=board",
  );
  assert.equal(loginDestination("patient", "/profile"), "/profile");
});
