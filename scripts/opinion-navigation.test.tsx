import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { workspaceParent } from "../src/lib/workspace-navigation";
import {
  buildOpinionBrief,
  parseOpinionBrief,
} from "../src/lib/second-opinion";
import {
  PageHeading,
  PortalHeadingContext,
} from "../src/components/page-heading";
import { DocumentPreviews } from "../src/components/document-previews";
Object.assign(globalThis, { React });

test("public titles stay in content and portals use their own header heading", () => {
  assert.match(
    renderToStaticMarkup(
      <PageHeading className="editorial-title">Treatments</PageHeading>,
    ),
    /<h1 class="editorial-title">Treatments<\/h1>/,
  );
  assert.equal(
    renderToStaticMarkup(
      <PortalHeadingContext.Provider value={true}>
        <PageHeading>Shared screen</PageHeading>
      </PortalHeadingContext.Provider>,
    ),
    "",
  );
});
test("direct appointment links and case/directory details return to an appropriate list for every role", () => {
  for (const root of ["patient", "ops", "admin", "compliance", "partner"])
    assert.equal(
      workspaceParent(`/${root}/tools/appointments/123`, root)?.href,
      `/${root}/tools/appointments`,
    );
  assert.equal(
    workspaceParent("/provider/tools/appointments/123", "provider_owner")?.href,
    "/provider?tab=consultations",
  );
  assert.equal(
    workspaceParent("/consultations/123", "doctor")?.href,
    "/provider?tab=consultations",
  );
  assert.equal(
    workspaceParent("/patient/cases/123", "patient")?.href,
    "/patient/cases",
  );
  assert.equal(
    workspaceParent("/admin/operations/123", "admin")?.href,
    "/admin/operations",
  );
  assert.equal(
    workspaceParent("/provider/tools/hospitals/example", "provider_owner")
      ?.href,
    "/provider/tools/hospitals",
  );
  assert.equal(workspaceParent("/patient/tools/appointments", "patient"), null);
});
test("the persisted brief preserves patient priorities and questions without inventing a clinical conclusion", () => {
  const brief = {
    currentPlan: "A proposed knee operation — records from my doctor",
    priorities: ["Discuss recovery", "Understand risks"],
    questions:
      "What alternatives should I discuss?\nWhat could change the plan?",
    records: ["Imaging reports"],
  };
  const encoded = buildOpinionBrief(brief);
  assert.deepEqual(parseOpinionBrief(encoded), brief);
  assert.equal(parseOpinionBrief("Ordinary patient question"), null);
  assert.equal(
    parseOpinionBrief("Second-opinion decision brief\n\nIncomplete"),
    null,
  );
});
test("report tiles use private preview URLs and escape file names", () => {
  const html = renderToStaticMarkup(
    <DocumentPreviews
      files={[
        {
          id: "test",
          file_name: "<script>.png",
          url: "/api/consultations/document?id=owner&documentId=test",
        },
      ]}
    />,
  );
  assert.match(html, /document-preview-thumbnail/);
  assert.match(html, /src="\/api\/consultations\/document/);
  assert.ok(!html.includes("<script>"));
  assert.match(html, /Open report/);
});
