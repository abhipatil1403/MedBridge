import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { NextRequest } from "next/server";
import {
  SmartMedicalImage,
  clinicalInitials,
} from "../src/components/smart-image";
import { SafeImage } from "../src/components/safe-image";
// The Next compiler supplies the JSX runtime in production. The isolated TSX
// runner uses the classic transform for source files with jsx:preserve.
Object.assign(globalThis, { React });
test("missing specialist portraits render the correct clinical identity", () => {
  assert.equal(clinicalInitials("Dr. Parinder Kumar Dogra"), "PK");
  assert.equal(clinicalInitials("Dr Ankita Chandra"), "AC");
  const html = renderToStaticMarkup(
    <SmartMedicalImage entityType="doctor" alt="Dr. Ankita Chandra" />,
  );
  assert.match(html, />AC</);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /aria-label="Dr. Ankita Chandra"/);
});
test("stock doctor placeholders never impersonate the named specialist", () => {
  const html = renderToStaticMarkup(
    <SafeImage
      src="https://images.unsplash.com/photo-1622253692010-333f2da6031d"
      fallbackSrc="https://images.unsplash.com/photo-1622253692010-333f2da6031d"
      alt="Parinder Kumar Dogra"
    />,
  );
  assert.match(html, />PK</);
  assert.doesNotMatch(html, /<img/);
});
test("hero starts with architecture and an eager, async WebP photograph", () => {
  const html = renderToStaticMarkup(
    <SmartMedicalImage
      src="/images/hero-care-hub.jpg"
      alt="Care hub"
      entityType="scene"
      priority
    />,
  );
  assert.match(html, /<svg/);
  assert.ok(html.includes('src="/images/hero-care-hub.webp"'));
  assert.match(html, /loading="eager"/);
  assert.match(html, /fetchPriority="high"/);
  assert.match(html, /decoding="async"/);
});
test("below the fold images retain a visible illustration while loading", () => {
  const html = renderToStaticMarkup(
    <SmartMedicalImage src="/images/missing.jpg" alt="Hospital atrium" />,
  );
  assert.match(html, /<svg/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /decoding="async"/);
});
let admin: any, originalFrom: any, partnerPost: any, compareGet: any;
before(async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://unit-test.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= "unit-test-key";
  admin = (await import("../src/lib/supabase/admin")).supabaseAdmin;
  originalFrom = admin.from;
  partnerPost = (await import("../src/app/api/partner-applications/route"))
    .POST;
  compareGet = (await import("../src/app/api/catalog/compare/route")).GET;
});
after(() => {
  if (admin) admin.from = originalFrom;
});
const application = {
  applicant_name: "Test Applicant",
  organization_name: "Test Mobility",
  email: "test@example.invalid",
  phone: "+000000000",
  city: "Delhi",
  country: "India",
  partner_type: "Transport",
  services: "Airport transfers and mobility assistance",
  consent: "yes",
};
const request = (body: unknown) =>
  new NextRequest("https://medbridge.test/api/partner-applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
test("partner form rejects invalid input before touching persistence", async () => {
  admin.from = () => {
    throw new Error("Unexpected database access");
  };
  assert.equal(
    (await partnerPost(request({ ...application, consent: "no" }))).status,
    400,
  );
  assert.equal(
    (await partnerPost(request({ ...application, email: "invalid" }))).status,
    400,
  );
});
test("partner confirmation requires a successful Supabase insert", async () => {
  let saved: any;
  admin.from = (table: string) => {
    assert.equal(table, "partner_applications");
    return {
      insert: (value: unknown) => {
        saved = value;
        return {
          select: () => ({
            single: async () => ({
              data: { id: "application-id" },
              error: null,
            }),
          }),
        };
      },
    };
  };
  const response = await partnerPost(request(application));
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { id: "application-id" });
  assert.equal(saved.status, "pending");
  assert.ok(saved.consent_at);
});
test("failed partner writes return an error, never a confirmation", async () => {
  admin.from = () => ({
    insert: () => ({
      select: () => ({
        single: async () => ({ data: null, error: { code: "TEST_FAILURE" } }),
      }),
    }),
  });
  const response = await partnerPost(request(application));
  assert.equal(response.status, 503);
  const data = await response.json();
  assert.equal(data.id, undefined);
  assert.match(data.error, /not been saved/);
});
test("empty or malformed comparison selections do not query providers", async () => {
  admin.from = () => {
    throw new Error("Unexpected database access");
  };
  const response = await compareGet(
    new NextRequest("https://medbridge.test/api/catalog/compare?ids=invalid"),
  );
  assert.deepEqual(await response.json(), { hospitals: [], doctors: [] });
});
test("comparison requests include actual package details and public visibility filters", async () => {
  const calls: any[] = [];
  admin.from = (table: string) => {
    const call: any = { table, filters: [] };
    calls.push(call);
    const builder: any = {
      select: (fields: string) => {
        call.fields = fields;
        return builder;
      },
      in: () => builder,
      eq: (field: string, value: unknown) => {
        call.filters.push([field, value]);
        return builder;
      },
      is: (field: string, value: unknown) => {
        call.filters.push([field, value]);
        return builder;
      },
      neq: (field: string, value: string) => {
        call.filters.push([field, value]);
        return builder;
      },
      then: (resolve: Function) =>
        Promise.resolve({ data: [], error: null }).then(resolve as any),
    };
    return builder;
  };
  const response = await compareGet(
    new NextRequest(
      "https://medbridge.test/api/catalog/compare?ids=00000000-0000-0000-0000-000000000001",
    ),
  );
  assert.equal(response.status, 200);
  assert.match(
    calls[0].fields,
    /hospital_stay_days,inclusions,exclusions,is_estimate/,
  );
  for (const call of calls)
    assert.deepEqual(call.filters, [
      ["compliance", "BLOCKED"],
      ["is_active", true],
      ["deleted_at", null],
      ["verification", "Disputed"],
    ]);
});
