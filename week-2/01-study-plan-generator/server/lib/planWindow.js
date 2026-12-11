// Deterministic calendar maths. The model is never asked to count days or hours: JavaScript does it.
export const MAX_PLAN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

// Midnight UTC of the calendar day `date` falls on.
export function utcDay(date) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

// Inclusive count of UTC calendar days from today to the deadline (today and deadline both count).
export function inclusiveDays(deadline, now = new Date()) {
  return Math.round((utcDay(deadline) - utcDay(now)) / DAY_MS) + 1;
}

// YYYY-MM-DD for each day of the plan, Day 1 = today.
export function planDates(days, now = new Date()) {
  const start = utcDay(now);
  return Array.from({ length: days }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10));
}

// { ok, days, availableHours } or { ok: false, error }. Past deadlines and plans over 30 days are refused.
export function planWindow(goal, now = new Date()) {
  const days = inclusiveDays(goal.deadline, now);
  if (days < 1) return { ok: false, error: "The goal deadline has already passed. Update the deadline first." };
  if (days > MAX_PLAN_DAYS) {
    return { ok: false, error: `AI plans support at most ${MAX_PLAN_DAYS} days; this goal needs ${days}.` };
  }
  const availableHours = Math.round(days * goal.hoursPerDay * 100) / 100;
  return { ok: true, days, availableHours };
}
