import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import assert from "node:assert/strict";
import { AssistantMessage } from "../src/components/assistant-message";
Object.assign(globalThis, { React });
test("assistant replies format headings, emphasis and lists without exposing raw markers", () => {
  const result = renderToStaticMarkup(
    <AssistantMessage
      content={
        "## Compare your options\n\nChoose a **specialty** first.\n\n* Hospital\n* Package\n\n1. Pick a city\n2. Set a budget"
      }
    />,
  );
  assert.match(result, /<h4>Compare your options<\/h4>/);
  assert.match(result, /<strong>specialty<\/strong>/);
  assert.match(result, /<ul>/);
  assert.match(result, /<ol>/);
  assert.doesNotMatch(result, /\*\*|## /);
});
test("comparison tables become readable stacked records rather than wide clipped text", () => {
  const result = renderToStaticMarkup(
    <AssistantMessage
      content={
        "| Step | Details |\n| --- | --- |\n| Choose care | Knee replacement |\n| Destination | Delhi |"
      }
    />,
  );
  assert.match(result, /role="list"/);
  assert.equal((result.match(/role="listitem"/g) || []).length, 2);
  assert.match(result, /Knee replacement/);
  assert.doesNotMatch(result, /\| ---|<table/);
});
test("model text cannot insert scripts, links or event handlers as HTML", () => {
  const result = renderToStaticMarkup(
    <AssistantMessage
      content={"<script>alert(1)</script>\n\n**<img src=x onerror=alert(1)>**"}
    />,
  );
  assert.match(result, /&lt;script&gt;/);
  assert.doesNotMatch(result, /<script|<img/);
});
