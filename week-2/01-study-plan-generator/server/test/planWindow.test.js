import { test } from "node:test";
import assert from "node:assert/strict";
import { inclusiveDays, planDates, planWindow } from "../lib/planWindow.js";

const now = new Date("2026-12-11T18:30:00Z");

test("deadline four days after today -> 5 inclusive days and a 7.5 hour budget", () => {
  assert.deepEqual(planWindow({ deadline: new Date("2026-12-15"), hoursPerDay: 1.5 }, now), {
    ok: true,
    days: 5,
    availableHours: 7.5,
  });
});

test("deadline today -> one day", () => {
  assert.equal(inclusiveDays(new Date("2026-12-11"), now), 1);
  assert.equal(planWindow({ deadline: new Date("2026-12-11T23:59:00Z"), hoursPerDay: 2 }, now).days, 1);
});

test("past deadline and plans over 30 days are refused", () => {
  assert.equal(planWindow({ deadline: new Date("2026-12-10"), hoursPerDay: 1 }, now).ok, false);
  assert.equal(planWindow({ deadline: new Date("2027-01-09"), hoursPerDay: 1 }, now).days, 30);
  assert.equal(planWindow({ deadline: new Date("2027-01-10"), hoursPerDay: 1 }, now).ok, false);
});

test("UTC calendar days, not 24-hour periods, and month boundaries", () => {
  assert.equal(inclusiveDays(new Date("2026-12-12T00:00:00Z"), new Date("2026-12-11T23:59:59Z")), 2);
  assert.deepEqual(planDates(3, new Date("2026-12-30T05:00:00Z")), ["2026-12-30", "2026-12-31", "2027-01-01"]);
});
