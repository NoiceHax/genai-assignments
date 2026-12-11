import { test } from "node:test";
import assert from "node:assert/strict";
import { serve } from "../../../../shared/test/http.js";
import { FakeLlm } from "../../../../shared/test/fakeLlm.js";
import { createApp } from "../app.js";
import { createMemory } from "../services/memory/index.js";
import { recallModel } from "./recallModel.js";

async function start(mode = "map", llm = recallModel()) {
  const memory = createMemory(mode);
  const http = await serve(createApp({ llm, memory }));
  const say = (conversationId, prompt) => http.call("POST", "/api/tutor/chat", { conversationId, prompt });
  return { http, llm, memory, say };
}

test("stateless milestone: model sees only system + current user message, so follow-ups fail", async () => {
  const { http, llm, say } = await start("stateless");
  await say("chat-1", "My preferred language is JavaScript.");
  const res = await say("chat-1", "Which language do I prefer?");
  assert.match(res.body.response, /don't know/);
  assert.deepEqual(llm.calls[1].map((m) => m.role), ["system", "user"]);
  await http.close();
});

test("array milestone: one global array leaks chat A into chat B", async () => {
  const { http, say } = await start("array");
  await say("A", "My preferred language is JavaScript.");
  const res = await say("B", "Which language do I prefer?");
  assert.equal(res.body.response, "Your preferred language is JavaScript.", "B saw A's history");
  await http.close();
});

test("map: chat A recalls JavaScript, chat B recalls Python, no cross-talk", async () => {
  const { http, llm, say } = await start();
  await say("chat-A", "My preferred language is JavaScript.");
  await say("chat-B", "My preferred language is Python.");
  const a = await say("chat-A", "Which language do I prefer?");
  const b = await say("chat-B", "Which language do I prefer?");
  assert.deepEqual(a.body, { conversationId: "chat-A", response: "Your preferred language is JavaScript." });
  assert.equal(b.body.response, "Your preferred language is Python.");
  const bInput = JSON.stringify(llm.calls[3]);
  assert.ok(!bInput.includes("JavaScript"), "B's model input contains nothing from A");
  await http.close();
});

test("map: model input is system, history in order, current prompt exactly once", async () => {
  const { http, llm, say } = await start();
  await say("c", "I am a beginner learning closures. Explain with a small example.");
  await say("c", "Simplify the previous example.");
  const input = llm.calls[1];
  assert.deepEqual(input.map((m) => m.role), ["system", "user", "assistant", "user"]);
  assert.equal(input[2].content, "Explanation #1: a closure keeps access to variables from where it was created.");
  assert.equal(input.filter((m) => m.content === "Simplify the previous example.").length, 1);
  await http.close();
});

test("follow-up 'previous example' uses the previous assistant message", async () => {
  const { http, say } = await start();
  await say("c", "Explain closures with an example.");
  const res = await say("c", "Explain the previous example again, simpler.");
  assert.match(res.body.response, /Simpler version of: "Explanation #1/);
  await http.close();
});

test("clear A -> 204 and A starts empty; B unaffected", async () => {
  const { http, llm, say } = await start();
  await say("A", "My preferred language is JavaScript.");
  await say("B", "My preferred language is Python.");
  assert.equal((await http.call("DELETE", "/api/tutor/conversations/A")).status, 204);
  assert.match((await say("A", "Which language do I prefer?")).body.response, /don't know/);
  assert.deepEqual(llm.calls.at(-1).map((m) => m.role), ["system", "user"]);
  assert.equal((await say("B", "Which language do I prefer?")).body.response, "Your preferred language is Python.");
  await http.close();
});

test("restart: a new process (new Map) has no history", async () => {
  const first = await start();
  await first.say("A", "My preferred language is JavaScript.");
  await first.http.close();
  const second = await start();
  assert.match((await second.say("A", "Which language do I prefer?")).body.response, /don't know/);
  await second.http.close();
});

test("invalid id or prompt -> 400 and no model call", async () => {
  const { http, llm, say } = await start();
  for (const [id, prompt] of [[undefined, "hi"], ["", "hi"], ["has space", "hi"], ["x".repeat(101), "hi"], [42, "hi"], ["ok", ""], ["ok", "   "], ["ok", 5], ["ok", "x".repeat(4001)]]) {
    assert.equal((await say(id, prompt)).status, 400, `${id} / ${String(prompt).slice(0, 10)}`);
  }
  assert.equal((await http.call("DELETE", "/api/tutor/conversations/bad%20id")).status, 400);
  assert.equal(llm.calls.length, 0);
  await http.close();
});

test("model failure or empty answer -> 502 and history unchanged", async () => {
  const llm = new FakeLlm(["first answer", new Error("quota"), "   ", "third answer"]);
  const { http, memory, say } = await start("map", llm);
  await say("c", "q1");
  assert.equal((await say("c", "q2 fails")).status, 502);
  assert.equal((await say("c", "q3 empty")).status, 502);
  assert.equal(memory.getHistory("c").length, 2);
  await say("c", "q4");
  assert.deepEqual(llm.calls.at(-1).map((m) => m.content).slice(1), ["q1", "first answer", "q4"]);
  await http.close();
});
