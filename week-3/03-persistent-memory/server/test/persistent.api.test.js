import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { startMongo } from "../../../../shared/test/mongo.js";
import { FakeLlm } from "../../../../shared/test/fakeLlm.js";
import { serve } from "../../../../shared/test/http.js";
import { createApp } from "../app.js";
import { createMongoHistory } from "../services/history.service.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { recallModel } from "./recallModel.js";

let mongo, llm, http;
before(async () => {
  mongo = await startMongo();
  await Message.syncIndexes();
});
after(async () => {
  await http?.close();
  await mongo.stop();
});
beforeEach(async () => {
  await mongo.reset();
  llm = recallModel();
  await http?.close();
  http = await serve(createApp({ llm }));
});
const say = (conversationId, prompt) => http.call("POST", "/api/tutor/chat", { conversationId, prompt });

test("fresh id, first turn -> one conversation and two messages", async () => {
  const res = await say("chat-1", "I am a beginner learning closures. Explain with a small example.");
  assert.equal(res.status, 200);
  assert.equal(res.body.conversationId, "chat-1");
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments({ conversationId: "chat-1" }), 2);
  const conv = await Conversation.findById("chat-1").lean();
  assert.equal(conv.title, "I am a beginner learning closures. Explain with a small example.");
});

test("second turn, same id -> same metadata (title kept), four messages, updatedAt moves", async () => {
  await say("chat-1", "My preferred language is JavaScript.");
  const first = await Conversation.findById("chat-1").lean();
  await new Promise((r) => setTimeout(r, 10));
  await say("chat-1", "Which language do I prefer?");
  const second = await Conversation.findById("chat-1").lean();
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments({ conversationId: "chat-1" }), 4);
  assert.equal(second.title, "My preferred language is JavaScript.");
  assert.equal(second.createdAt.getTime(), first.createdAt.getTime());
  assert.ok(second.updatedAt > first.updatedAt);
});

test("title is the first prompt truncated to 100 characters", async () => {
  await say("long", "x".repeat(150));
  assert.equal((await Conversation.findById("long").lean()).title.length, 100);
});

test("restart the backend and reuse the id -> stored history informs the response", async () => {
  await say("chat-1", "My preferred language is JavaScript.");
  await http.close();
  const fresh = recallModel();
  http = await serve(createApp({ llm: fresh })); // brand-new app, nothing in RAM
  const res = await say("chat-1", "Which language do I prefer?");
  assert.equal(res.body.response, "Your preferred language is JavaScript.");
  assert.deepEqual(fresh.calls[0].map((m) => m.role), ["system", "user", "assistant", "user"]);
});

test("different id -> no messages from the first conversation in the model input", async () => {
  await say("chat-A", "My preferred language is JavaScript.");
  const res = await say("chat-B", "Which language do I prefer?");
  assert.match(res.body.response, /don't know/);
  assert.ok(!JSON.stringify(llm.calls.at(-1)).includes("JavaScript"));
});

test("history is chronological with _id as tie-breaker and only role/content reach the model", async () => {
  // Same createdAt for every message: order must still be deterministic by _id.
  const t = new Date("2026-12-11T10:00:00Z");
  await Conversation.create({ _id: "tie", title: "tie" });
  await Message.insertMany(["u1", "a1", "u2", "a2"].map((c, i) => ({
    conversationId: "tie", role: i % 2 ? "assistant" : "user", content: c, createdAt: t, updatedAt: t,
  })));
  await say("tie", "next");
  assert.deepEqual(llm.calls[0].slice(1).map((m) => m.content), ["u1", "a1", "u2", "a2", "next"]);
  for (const m of llm.calls[0]) assert.deepEqual(Object.keys(m).sort(), ["content", "role"]);
});

test("GET /api/conversations -> correct titles, latest activity first, no model call", async () => {
  await say("one", "First chat about closures");
  await new Promise((r) => setTimeout(r, 10));
  await say("two", "Second chat about promises");
  await new Promise((r) => setTimeout(r, 10));
  await say("one", "a follow-up in chat one");
  const calls = llm.calls.length;
  const res = await http.call("GET", "/api/conversations");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((c) => [c.id, c.title]), [
    ["one", "First chat about closures"],
    ["two", "Second chat about promises"],
  ]);
  assert.ok(res.body[0].updatedAt);
  assert.equal(llm.calls.length, calls);
});

test("GET messages: ordered for an existing conversation, 404 unknown, 400 invalid", async () => {
  await say("c1", "q1");
  await say("c1", "q2");
  const res = await http.call("GET", "/api/conversations/c1/messages");
  assert.equal(res.status, 200);
  assert.equal(res.body.conversationId, "c1");
  assert.deepEqual(res.body.messages.map((m) => [m.role, m.content.slice(0, 2)]), [
    ["user", "q1"], ["assistant", "Ex"], ["user", "q2"], ["assistant", "Ex"],
  ]);
  assert.equal((await http.call("GET", "/api/conversations/nope/messages")).status, 404);
  assert.equal((await http.call("GET", "/api/conversations/bad%20id/messages")).status, 400);
});

test("invalid input -> 400, nothing written", async () => {
  assert.equal((await say("bad id", "hi")).status, 400);
  assert.equal((await say("ok", "  ")).status, 400);
  assert.equal(await Message.countDocuments(), 0);
  assert.equal(llm.calls.length, 0);
});

test("provider failure or empty answer -> 502 and no new turn written", async () => {
  const failing = new FakeLlm(["fine", new Error("quota"), ""]);
  await http.close();
  http = await serve(createApp({ llm: failing }));
  await say("c", "q1");
  assert.equal((await say("c", "q2")).status, 502);
  assert.equal((await say("new-id", "q3")).status, 502);
  assert.equal(await Message.countDocuments(), 2);
  assert.equal(await Conversation.countDocuments(), 1, "no metadata created for the failed new conversation");
});

test("database unavailable -> controlled 500 and no false success", async () => {
  const real = createMongoHistory();
  const down = Object.assign(new Error("connection refused"), { name: "MongoServerSelectionError" });
  const scenarios = {
    "read fails": { ...real, getHistory: async () => { throw down; } },
    "write fails": { ...real, appendTurn: async () => { throw down; } },
  };
  for (const [name, history] of Object.entries(scenarios)) {
    await http.close();
    http = await serve(createApp({ llm: recallModel(), history }));
    const res = await say("c", "hello");
    assert.equal(res.status, 500, name);
    assert.ok(!("response" in res.body), name);
  }
  for (const path of ["/api/conversations", "/api/conversations/c/messages"]) {
    await http.close();
    http = await serve(createApp({ llm, history: { ...real, listConversations: async () => { throw down; }, getConversationMessages: async () => { throw down; } } }));
    assert.equal((await http.call("GET", path)).status, 500);
  }
});

test("DELETE clears one conversation and its messages", async () => {
  await say("a", "q");
  await say("b", "q");
  assert.equal((await http.call("DELETE", "/api/tutor/conversations/a")).status, 204);
  assert.equal(await Message.countDocuments({ conversationId: "a" }), 0);
  assert.equal(await Message.countDocuments({ conversationId: "b" }), 2);
  assert.equal((await http.call("GET", "/api/conversations/a/messages")).status, 404);
});

test("the compound index exists", async () => {
  const indexes = await Message.collection.indexes();
  assert.ok(indexes.some((i) => JSON.stringify(i.key) === JSON.stringify({ conversationId: 1, createdAt: 1, _id: 1 })));
});
