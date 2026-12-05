import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bookingIdentity,
  clearBookingIdentity,
} from "../src/lib/booking-identity";

test("booking checks deduplicate, clear after account changes, and retry connection failures", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    clearBookingIdentity();
    globalThis.fetch = (async (url) => {
      assert.equal(url, "/api/consultations/identity");
      calls++;
      return Response.json({ actor: { id: "patient-a", role: "patient" } });
    }) as typeof fetch;
    const [a, b] = await Promise.all([bookingIdentity(), bookingIdentity()]);
    assert.equal(calls, 1);
    assert.equal(a.id, b.id);
    clearBookingIdentity();
    globalThis.fetch = (async () => {
      calls++;
      return Response.json({}, { status: 401 });
    }) as typeof fetch;
    assert.equal(await bookingIdentity(), null);
    assert.equal(calls, 2);
    clearBookingIdentity();
    globalThis.fetch = (async () => {
      throw Error("Connection interrupted");
    }) as typeof fetch;
    await assert.rejects(bookingIdentity(), /Connection interrupted/);
    globalThis.fetch = (async () =>
      Response.json({ actor: { id: "patient-b" } })) as typeof fetch;
    assert.equal((await bookingIdentity()).id, "patient-b");
  } finally {
    globalThis.fetch = original;
    clearBookingIdentity();
  }
});
