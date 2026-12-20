import test from "node:test";
import assert from "node:assert/strict";
import {
  addDaysKey,
  dateKeyInZone,
  groupAppointmentsByDay,
  monthGridFromKey,
  safeZone,
  timeMinutesInZone,
  weekDaysFromKey,
} from "../src/lib/calendar-grid";

test("calendar timezone helpers convert UTC instants accurately and fall back on invalid zones", () => {
  assert.equal(safeZone("Asia/Kolkata"), "Asia/Kolkata");
  assert.equal(safeZone("Not/AZone"), "UTC");
  // 2026-12-20 20:00 UTC is 2026-12-21 01:30 IST
  assert.equal(dateKeyInZone("2026-12-20T20:00:00Z", "Asia/Kolkata"), "2026-12-21");
  assert.equal(timeMinutesInZone("2026-12-20T20:00:00Z", "Asia/Kolkata"), 90);
});

test("week and month grids always start on Monday and keep exact cell counts", () => {
  const week = weekDaysFromKey("2026-12-20"); // Sunday -> week starts Monday 2026-12-14
  assert.equal(week.length, 7);
  assert.equal(week[0], "2026-12-14");
  assert.equal(week[6], "2026-12-20");
  assert.equal(addDaysKey("2026-12-31", 1), "2027-01-01");

  const month = monthGridFromKey("2026-12-15");
  assert.equal(month.length, 42);
  assert.equal(month.filter((c) => c.inMonth).length, 31);
});

test("appointments group by viewer timezone day and separate unscheduled requests", () => {
  const grouped = groupAppointmentsByDay(
    [
      { id: "a", starts_at: "2026-12-20T14:00:00Z", status: "confirmed" },
      { id: "b", starts_at: "2026-12-20T09:00:00Z", status: "confirmed" },
      { id: "c", starts_at: null, status: "requested" },
    ],
    "UTC",
  );
  assert.deepEqual(
    grouped.byDay["2026-12-20"].map((x) => x.id),
    ["b", "a"],
  );
  assert.deepEqual(
    grouped.unscheduled.map((x) => x.id),
    ["c"],
  );
});
