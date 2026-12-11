import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { startMongo } from "../../../../shared/test/mongo.js";
import { FakeLlm } from "../../../../shared/test/fakeLlm.js";
import { serve } from "../../../../shared/test/http.js";
import { createApp } from "../app.js";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";

const NOW = new Date("2026-12-11T09:00:00Z");
let mongo, llm, http;

before(async () => {
  mongo = await startMongo();
  await StudyPlan.syncIndexes();
});
after(async () => mongo.stop());
beforeEach(async () => {
  await mongo.reset();
  llm = new FakeLlm();
  if (http) await http.close();
  http = await serve(createApp({ llm, now: () => NOW }));
});
after(async () => http?.close());

const seedGoal = (overrides = {}) =>
  StudyGoal.create({
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline: new Date("2026-12-15"),
    hoursPerDay: 1.5,
    proficiency: "Beginner",
    ...overrides,
  });

test("preview: 5 inclusive days, 7.5 h budget, goal context in the prompt, nothing saved", async () => {
  const goal = await seedGoal();
  llm.queue("Day 1 (2026-12-11): Hooks ...");
  const res = await http.call("POST", "/api/plans/preview", { goalId: goal.id });
  assert.equal(res.status, 200);
  assert.equal(res.body.days, 5);
  assert.equal(res.body.availableHours, 7.5);
  assert.equal(res.body.goalVersion, goal.updatedAt.toISOString());
  assert.equal(res.body.generatedPlan, "Day 1 (2026-12-11): Hooks ...");
  assert.ok(res.body.previewId);

  const [system, user] = llm.calls[0];
  assert.equal(system.role, "system");
  assert.match(system.content, /hard budget/);
  for (const s of ["Hooks, Routing, Redux", "Proficiency: Beginner", "Deadline: 2026-12-15", "Days: 5", "Hours per day: 1.5", "Total hours: 7.5", "Day 5: 2026-12-15"]) {
    assert.ok(user.content.includes(s), `prompt missing: ${s}`);
  }
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("preview ignores client-supplied hours and deadline", async () => {
  const goal = await seedGoal();
  const res = await http.call("POST", "/api/plans/preview", { goalId: goal.id, hoursPerDay: 20, deadline: "2027-01-01" });
  assert.equal(res.body.availableHours, 7.5);
  assert.ok(!llm.calls[0][1].content.includes("2027-01-01"));
});

test("deadline today -> one-day plan", async () => {
  const goal = await seedGoal({ deadline: new Date("2026-12-11") });
  const res = await http.call("POST", "/api/plans/preview", { goalId: goal.id });
  assert.equal(res.status, 200);
  assert.equal(res.body.days, 1);
  assert.equal(res.body.availableHours, 1.5);
});

test("past deadline or more than 30 days -> 400 and no model call", async () => {
  for (const deadline of ["2026-12-10", "2027-01-10"]) {
    const goal = await seedGoal({ deadline: new Date(deadline) });
    const res = await http.call("POST", "/api/plans/preview", { goalId: goal.id });
    assert.equal(res.status, 400, deadline);
  }
  assert.equal(llm.calls.length, 0);
});

test("preview and regenerate create no StudyPlan documents", async () => {
  const goal = await seedGoal();
  for (let i = 0; i < 3; i++) assert.equal((await http.call("POST", "/api/plans/preview", { goalId: goal.id })).status, 200);
  assert.equal(llm.calls.length, 3);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm saves exactly one ai plan with the right goalId and does not call the model", async () => {
  const goal = await seedGoal();
  llm.queue("Day 1: Hooks basics (1h), practice (30m)");
  const preview = (await http.call("POST", "/api/plans/preview", { goalId: goal.id })).body;
  const edited = preview.generatedPlan + "\nMy own note.";
  const res = await http.call("POST", "/api/plans/confirm", { ...preview, generatedPlan: edited });
  assert.equal(res.status, 201);
  assert.equal(res.body.source, "ai");
  assert.equal(res.body.goalId, goal.id);
  assert.equal(res.body.generatedPlan, edited);
  assert.equal(llm.calls.length, 1, "confirm must not call Gemini again");
  assert.equal(await StudyPlan.countDocuments({ goalId: goal._id, source: "ai" }), 1);
});

test("bonus: confirming the same preview twice saves one plan", async () => {
  const goal = await seedGoal();
  const preview = (await http.call("POST", "/api/plans/preview", { goalId: goal.id })).body;
  const [a, b] = await Promise.all([
    http.call("POST", "/api/plans/confirm", preview),
    http.call("POST", "/api/plans/confirm", preview),
  ]);
  assert.deepEqual([a.status, b.status].sort(), [200, 201]);
  assert.equal(a.body._id, b.body._id);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("goal edited after preview -> 409 and nothing saved", async () => {
  const goal = await seedGoal();
  const preview = (await http.call("POST", "/api/plans/preview", { goalId: goal.id })).body;
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((await http.call("PATCH", `/api/goals/${goal.id}`, { hoursPerDay: 3 })).status, 200);
  const res = await http.call("POST", "/api/plans/confirm", preview);
  assert.equal(res.status, 409);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("invalid id -> 400, unknown id -> 404, no model call", async () => {
  assert.equal((await http.call("POST", "/api/plans/preview", { goalId: "abc" })).status, 400);
  assert.equal((await http.call("POST", "/api/plans/preview", {})).status, 400);
  assert.equal((await http.call("POST", "/api/plans/preview", { goalId: "6758f1f1f1f1f1f1f1f1f1f1" })).status, 404);
  assert.equal(llm.calls.length, 0);
  const confirm = { goalId: "6758f1f1f1f1f1f1f1f1f1f1", goalVersion: NOW.toISOString(), generatedPlan: "x" };
  assert.equal((await http.call("POST", "/api/plans/confirm", confirm)).status, 404);
});

test("empty model answer or provider error -> 502 and no saved plan", async () => {
  const goal = await seedGoal();
  llm.queue("   ", new Error("quota exceeded key=secret"));
  assert.equal((await http.call("POST", "/api/plans/preview", { goalId: goal.id })).status, 502);
  const res = await http.call("POST", "/api/plans/preview", { goalId: goal.id });
  assert.equal(res.status, 502);
  assert.ok(!JSON.stringify(res.body).includes("secret"));
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm rejects blank, oversized or malformed drafts with 400", async () => {
  const goal = await seedGoal();
  const ok = { goalId: goal.id, goalVersion: goal.updatedAt.toISOString(), generatedPlan: "Day 1" };
  for (const bad of [
    { ...ok, generatedPlan: "   " },
    { ...ok, generatedPlan: "x".repeat(50001) },
    { ...ok, generatedPlan: 5 },
    { ...ok, goalVersion: "yesterday" },
    { ...ok, previewId: "<script>" },
  ]) {
    assert.equal((await http.call("POST", "/api/plans/confirm", bad)).status, 400);
  }
  assert.equal((await http.call("POST", "/api/plans/confirm", "{oops")).status, 400);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm re-checks the date: deadline passed since the preview -> 400", async () => {
  const goal = await seedGoal({ deadline: new Date("2026-12-11") });
  const preview = (await http.call("POST", "/api/plans/preview", { goalId: goal.id })).body;
  const later = await serve(createApp({ llm, now: () => new Date("2026-12-12T09:00:00Z") }));
  assert.equal((await later.call("POST", "/api/plans/confirm", preview)).status, 400);
  await later.close();
});

test("database failure -> 500, not a false success", async () => {
  const goal = await seedGoal();
  const original = StudyGoal.findById;
  StudyGoal.findById = () => ({ lean: async () => { throw Object.assign(new Error("connection lost"), { name: "MongoNetworkError" }); } });
  try {
    const res = await http.call("POST", "/api/plans/preview", { goalId: goal.id });
    assert.equal(res.status, 500);
    assert.equal(llm.calls.length, 0);
  } finally {
    StudyGoal.findById = original;
  }
});

test("chat is validated and returns only text", async () => {
  assert.equal((await http.call("POST", "/api/ai/chat", { prompt: " " })).status, 400);
  llm.queue("Closures keep variables alive.");
  assert.deepEqual((await http.call("POST", "/api/ai/chat", { prompt: "What is a closure?" })).body, {
    response: "Closures keep variables alive.",
  });
});
