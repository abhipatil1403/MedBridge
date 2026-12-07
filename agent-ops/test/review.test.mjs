import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewContext, refreshedCaseDraft } from "../src/review.mjs";
import { currentActionContext } from "../src/actions.mjs";

function fixture(overrides = {}) {
  const rows = {
    cases: {
      id: "case",
      patient_id: "patient",
      case_number: "TEST",
      stage: "2_review",
      emergency_flagged: false,
    },
    user_profiles: {
      full_name: "Synthetic recipient",
      is_active: true,
      preferred_language: "en",
      timezone: null,
    },
    case_messages: [
      {
        id: "message",
        sender_type: "patient",
        message_text: "When is my appointment?",
        emergency_triggered: false,
      },
    ],
    teleconsultations: [
      {
        id: "consultation",
        payment_status: "paid",
        workflow_state: "scheduled",
        starts_at: "2026-12-09T04:00:00Z",
      },
    ],
    quotes: [],
    ...overrides,
  };
  return {
    from(table) {
      const result = { data: rows[table], error: null };
      const query = {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        neq() {
          return this;
        },
        order() {
          return this;
        },
        limit() {
          return this;
        },
        maybeSingle() {
          return Promise.resolve(result);
        },
        then(resolve) {
          return Promise.resolve(result).then(resolve);
        },
      };
      return query;
    },
  };
}
const action = () => ({
  id: "draft",
  kind: "case_reply",
  status: "proposed",
  payload: {
    case_id: "case",
    message_id: "message",
    language: "English",
    preferred_language: "en",
    routes: ["appointment"],
    consultation_snapshot: {
      id: "consultation",
      payment_status: "paid",
      workflow_state: "scheduled",
      starts_at: "2026-12-09T04:00:00Z",
    },
    quote_snapshot: null,
    body: "A substantive administrative draft for review before delivery.",
  },
});
test("reviewing a deleted case returns a readable unavailable state rather than a database 400", async () => {
  const result = await reviewContext(fixture({ cases: null }), action(), {});
  assert.equal(result.review.code, "RECORD_UNAVAILABLE");
  assert.equal(result.review.can_approve, false);
  assert.equal(result.review.can_refresh, false);
  await assert.rejects(
    currentActionContext(fixture({ cases: null }), action(), {}),
    { code: "RECORD_UNAVAILABLE" },
  );
});
test("changed appointment facts block approval but allow explicit rebuilding and re-review", async () => {
  const db = fixture({ teleconsultations: [] });
  const before = await reviewContext(db, action(), {});
  assert.equal(before.recipient.full_name, "Synthetic recipient");
  assert.equal(before.review.can_approve, false);
  assert.equal(before.review.can_refresh, true);
  const refreshed = await refreshedCaseDraft(db, action());
  assert.equal(refreshed.payload.consultation_snapshot, null);
  assert.match(refreshed.payload.body, /needs to confirm/);
  const after = await reviewContext(db, { ...action(), ...refreshed }, {});
  assert.equal(after.review.can_approve, true);
});
test("answered, emergency and closed conversations cannot be rebuilt or approved", async () => {
  for (const changed of [
    { case_messages: [{ id: "reply", sender_type: "coordinator" }] },
    {
      case_messages: [
        { id: "message", sender_type: "patient", emergency_triggered: true },
      ],
    },
    { cases: { id: "case", patient_id: "patient", stage: "10_closed" } },
  ]) {
    const result = await reviewContext(fixture(changed), action(), {});
    assert.equal(result.review.can_approve, false);
    assert.equal(result.review.can_refresh, false);
    await assert.rejects(refreshedCaseDraft(fixture(changed), action()), {
      code: "ACTION_STALE",
    });
  }
});
test("a valid case reply can be reviewed without a recorded timezone", async () => {
  const result = await reviewContext(fixture(), action(), {});
  assert.equal(result.review.can_approve, true);
  assert.equal(result.recipient.timezone, null);
  assert.equal(result.question, "When is my appointment?");
});

test("a concurrent review conflict is reported as stale even if it happens after the initial read", async () => {
  const { mutate } = await import("../src/api.mjs");
  const id = "123e4567-e89b-42d3-a456-426614174000";
  const row = { ...action(), id, revision: 1 };
  const query = {
    select() {
      return this;
    },
    eq() {
      return this;
    },
    async maybeSingle() {
      return { data: row, error: null };
    },
  };
  const db = {
    from() {
      return query;
    },
    async rpc() {
      return {
        data: null,
        error: {
          code: "P0001",
          message:
            "This draft changed. Refresh and review the exact current content.",
        },
      };
    },
  };
  await assert.rejects(
    mutate(db, {}, { id: "admin" }, "/api/actions", {
      id,
      revision: 1,
      action: "reject",
    }),
    { code: "ACTION_STALE" },
  );
});
