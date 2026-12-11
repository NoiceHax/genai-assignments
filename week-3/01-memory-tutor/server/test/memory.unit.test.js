// Bonus: dependency-free unit tests for the memory services (node:test only).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createMapMemory } from "../services/memory/map.js";
import { createArrayMemory } from "../services/memory/array.js";
import { createMemory } from "../services/memory/index.js";

test("map: unseen id -> empty history, and reading creates nothing", () => {
  const m = createMapMemory();
  assert.deepEqual(m.getHistory("new"), []);
  assert.equal(m.size(), 0);
});

test("map: turns stored in order, per id", () => {
  const m = createMapMemory();
  m.appendTurn("a", "q1", "r1");
  m.appendTurn("b", "qb", "rb");
  m.appendTurn("a", "q2", "r2");
  assert.deepEqual(m.getHistory("a"), [
    { role: "user", content: "q1" }, { role: "assistant", content: "r1" },
    { role: "user", content: "q2" }, { role: "assistant", content: "r2" },
  ]);
  assert.equal(m.getHistory("b").length, 2);
});

test("map: returned history is a copy", () => {
  const m = createMapMemory();
  m.appendTurn("a", "q", "r");
  const h = m.getHistory("a");
  h.push({ role: "user", content: "injected" });
  h[0].content = "changed";
  assert.deepEqual(m.getHistory("a"), [{ role: "user", content: "q" }, { role: "assistant", content: "r" }]);
});

test("map: clear removes one id only", () => {
  const m = createMapMemory();
  m.appendTurn("a", "q", "r");
  m.appendTurn("b", "q", "r");
  m.clear("a");
  assert.deepEqual(m.getHistory("a"), []);
  assert.equal(m.getHistory("b").length, 2);
});

test("array (unsafe demo): every id shares one history", () => {
  const m = createArrayMemory();
  m.appendTurn("a", "secret from A", "ok");
  assert.equal(m.getHistory("b")[0].content, "secret from A");
  m.clear("b");
  assert.deepEqual(m.getHistory("a"), [], "clearing B wiped A too");
});

test("unknown mode is rejected", () => {
  assert.throws(() => createMemory("redis"), /MEMORY_MODE/);
});
