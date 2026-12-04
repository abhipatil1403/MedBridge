import assert from "node:assert/strict";
import { test } from "node:test";
import {
  catalogueSuggestions,
  matchingSuggestions,
} from "../src/lib/hero-search";
import {
  historyKey,
  readConversations,
  saveConversation,
  welcomeMessage,
} from "../src/lib/assistant-history";
test("hero suggestions use actual catalogue values, deduplicate and match partial input", () => {
  const list = catalogueSuggestions([
    { treatment_name: "Knee Replacement", specialty_name: "Orthopedics" },
    { treatment_name: " knee replacement ", specialty_name: "Orthopedics" },
    { treatment_name: null, specialty_name: "Cardiology" },
  ]);
  assert.equal(list.length, 3);
  assert.deepEqual(matchingSuggestions(list, " KNEE "), [
    { label: "Knee Replacement", kind: "Treatment" },
  ]);
  assert.deepEqual(matchingSuggestions(list, "nonexistent"), []);
  assert.ok(
    matchingSuggestions(list, "").every((s) =>
      list.some((v) => v.label === s.label),
    ),
  );
});
test("conversation history survives serialization and preserves separate conversations", () => {
  const first = saveConversation([], "first", [
    welcomeMessage,
    { role: "user", content: "Find a knee specialist" },
    {
      role: "assistant",
      content: "Which city?",
      uiCards: [{ type: "hospital_comparison", hospitals: [] }],
    },
  ]);
  const second = saveConversation(first, "second", [
    welcomeMessage,
    { role: "user", content: "Visa checklist" },
  ]);
  const loaded = readConversations(JSON.stringify(second));
  assert.equal(loaded.length, 2);
  assert.equal(loaded[1].messages[2].content, "Which city?");
  assert.deepEqual(loaded[1].messages[2].uiCards, first[0].messages[2].uiCards);
  assert.deepEqual(saveConversation(loaded, "empty", [welcomeMessage]), loaded);
  assert.notEqual(
    historyKey("patient-a", "case-a"),
    historyKey("patient-b", "case-a"),
  );
  assert.notEqual(
    historyKey("patient-a", "case-a"),
    historyKey("patient-a", "case-b"),
  );
  assert.notEqual(historyKey("patient-a"), historyKey("guest"));
});
test("damaged browser history is ignored and stored collections stay bounded", () => {
  assert.deepEqual(readConversations("broken"), []);
  assert.deepEqual(readConversations('{"messages":[]}'), []);
  const rows = Array.from({ length: 30 }, (_, i) => ({
    id: String(i),
    title: "Question",
    updatedAt: new Date().toISOString(),
    messages: [
      { role: "tool", content: "internal" },
      { role: "user", content: "hello" },
    ],
  }));
  const result = readConversations(JSON.stringify(rows));
  assert.equal(result.length, 20);
  assert.equal(result[0].messages.length, 1);
  assert.equal(result[0].messages[0].role, "user");
});
