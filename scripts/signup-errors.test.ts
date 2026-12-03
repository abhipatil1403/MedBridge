import { test } from "node:test";
import assert from "node:assert/strict";
import { signupErrorResponse } from "../src/lib/signup-errors";

test("database failures are service errors and do not expose database details", () => {
  const failure = signupErrorResponse({
    status: 500,
    message: "Database error saving new user",
  });
  assert.equal(failure.status, 503);
  assert.equal(failure.body.code, "auth_service_unavailable");
  assert.doesNotMatch(failure.body.error, /Database/);
});

test("rate limits retain their retryable HTTP status and upstream code", () => {
  const failure = signupErrorResponse({
    status: 429,
    code: "over_request_rate_limit",
    message: "Please try again later",
  });
  assert.equal(failure.status, 429);
  assert.equal(failure.body.code, "over_request_rate_limit");
});

test("password validation remains an actionable client error", () => {
  const failure = signupErrorResponse({
    status: 422,
    code: "weak_password",
    message: "Password should contain a number",
  });
  assert.equal(failure.status, 422);
  assert.equal(failure.body.error, "Password should contain a number");
});

test("invalid project credentials and disabled signup are not blamed on form input", () => {
  for (const status of [401, 403]) {
    assert.equal(
      signupErrorResponse({ status, message: "Configuration rejected" }).status,
      503,
    );
  }
});

test("ordinary signup rejection keeps its explanation", () => {
  const failure = signupErrorResponse({
    status: 400,
    message: "Email address is invalid",
  });
  assert.equal(failure.status, 400);
  assert.equal(failure.body.error, "Email address is invalid");
});
