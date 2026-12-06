import React from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { test } from "node:test";
import { ProfileSettings } from "../src/app/profile/profile-settings";
import { CurrencyProvider } from "../src/context/currency-context";
import { TimezoneSelect } from "../src/components/country-fields";
import { loadPatientExport } from "../src/lib/patient-data-export";
import type { UserProfile } from "../src/types/database";
Object.assign(globalThis, { React });
test("the timezone selector displays valid browser aliases instead of an empty placeholder", () => {
  for (const timezone of ["Asia/Calcutta", "US/Eastern", "Europe/Kiev"]) {
    const html = renderToStaticMarkup(
      <TimezoneSelect value={timezone} onChange={() => {}} />,
    );
    assert.match(html, new RegExp(timezone));
    assert.doesNotMatch(html, /Choose your timezone/);
  }
});
const patient: UserProfile = {
  id: "patient-a",
  full_name: "Account Holder",
  email: "holder@example.invalid",
  phone: null,
  country: null,
  preferred_language: "English",
  role: "patient",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
};
const render = (profile: UserProfile, hospitalName: string | null = null) =>
  renderToStaticMarkup(
    <AppRouterContext.Provider
      value={
        {
          push() {},
          replace() {},
          refresh() {},
          prefetch() {},
          back() {},
          forward() {},
        } as any
      }
    >
      <CurrencyProvider>
        <ProfileSettings profile={profile} hospitalName={hospitalName} />
      </CurrencyProvider>
    </AppRouterContext.Provider>,
  );
test("account settings render stored identity and honest companion guidance", () => {
  const html = render(patient);
  assert.match(html, /Account Holder/);
  assert.match(html, /holder@example.invalid/);
  assert.match(html, /Not provided/);
  assert.match(html, /Companion requests are managed for each case/);
  assert.match(html, /href="\/patient\/cases"/);
  assert.doesNotMatch(
    html,
    /Tariq|tariq@gmail|Delhi NCR|United Arab Emirates|Authorized Co-Decider|HIPAA|48 hours|Guarantee/,
  );
});
test("a provider receives its actual affiliation and workspace, without patient-only controls", () => {
  const html = render(
    { ...patient, role: "provider_owner" },
    "Actual Hospital",
  );
  assert.match(html, /Actual Hospital/);
  assert.match(html, /href="\/provider"/);
  assert.doesNotMatch(
    html,
    /Request deletion|Download records|Family &amp; companion|JCI &amp; NABH Vetted/,
  );
});
test("patient exports scope every relation to the authenticated owner's cases", async () => {
  const calls: Array<{ table: string; filters: unknown[][] }> = [];
  const database = {
    from(table: string) {
      const call = { table, filters: [] as unknown[][] };
      calls.push(call);
      const data =
        table === "cases"
          ? [
              {
                id: "own-case",
                patient_id: patient.id,
                guest_session_token: "private-capability",
              },
            ]
          : [];
      const query: any = {
        select() {
          return query;
        },
        order() {
          return query;
        },
        eq(...args: unknown[]) {
          call.filters.push(["eq", ...args]);
          return query;
        },
        in(...args: unknown[]) {
          call.filters.push(["in", ...args]);
          return query;
        },
        then(resolve: any) {
          return Promise.resolve({ data, error: null }).then(resolve);
        },
      };
      return query;
    },
  };
  const result = await loadPatientExport(patient, database as any);
  assert.deepEqual(calls.find((c) => c.table === "cases")?.filters, [
    ["eq", "patient_id", patient.id],
  ]);
  assert.deepEqual(calls.find((c) => c.table === "notifications")?.filters, [
    ["eq", "user_id", patient.id],
  ]);
  for (const call of calls.filter(
    (c) => !["cases", "notifications"].includes(c.table),
  ))
    assert.deepEqual(call.filters[0], ["in", "case_id", ["own-case"]]);
  assert.ok(
    calls
      .find((c) => c.table === "quotes")
      ?.filters.some(
        (f) => f[0] === "eq" && f[1] === "is_verified" && f[2] === true,
      ),
  );
  assert.doesNotMatch(
    JSON.stringify(result),
    /private-capability|guest_session_token/,
  );
});
test("staff accounts cannot use the patient export loader", async () => {
  const database = {
    from() {
      throw new Error("Unexpected database read");
    },
  };
  await assert.rejects(
    loadPatientExport({ ...patient, role: "admin" }, database as any),
    /Patient access required/,
  );
});
test("a failed record read cannot be downloaded as a misleading empty export", async () => {
  const database = {
    from() {
      const query: any = {
        select: () => query,
        eq: () => query,
        order: () => query,
        then: (resolve: any) =>
          Promise.resolve({ data: null, error: { message: "offline" } }).then(
            resolve,
          ),
      };
      return query;
    },
  };
  await assert.rejects(
    loadPatientExport(patient, database as any),
    /could not be loaded/,
  );
});
