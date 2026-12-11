import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, newChat, selectChat, startSend, receiveReply, failSend, removeChat } from "../src/chatState.js";

test("new chat gets its own id and a blank transcript; old chat kept", () => {
  let s = initialState("A");
  s = startSend(s, "A", "hello");
  s = receiveReply(s, "A", "hi");
  s = newChat(s, "B");
  assert.equal(s.activeId, "B");
  assert.deepEqual(s.chats.B.messages, []);
  assert.equal(s.chats.A.messages.length, 2);
  assert.deepEqual(s.order, ["B", "A"]);
});

test("switching back restores A's transcript", () => {
  let s = newChat(receiveReply(startSend(initialState("A"), "A", "q"), "A", "r"), "B");
  s = selectChat(s, "A");
  assert.equal(s.activeId, "A");
  assert.deepEqual(s.chats.A.messages.map((m) => m.text), ["q", "r"]);
});

test("title comes from the first message, truncated", () => {
  let s = startSend(initialState("A"), "A", "Explain JavaScript closures with a tiny example please");
  assert.equal(s.chats.A.title, "Explain JavaScript closures with a tiny …");
  s = startSend(receiveReply(s, "A", "ok"), "A", "second");
  assert.equal(s.chats.A.title, "Explain JavaScript closures with a tiny …");
});

test("switching and new chat are blocked while pending", () => {
  let s = newChat(initialState("A"), "B");
  s = startSend(s, "B", "q");
  assert.equal(selectChat(s, "A").activeId, "B");
  assert.equal(newChat(s, "C"), s);
  assert.equal(removeChat(s, "B", "X"), s);
});

test("a reply is routed to the originating chat even if the active chat changed", () => {
  let s = newChat(initialState("A"), "B");
  s = startSend(s, "B", "question from B");
  s = { ...s, activeId: "A" }; // simulate a switch that slipped through
  s = receiveReply(s, "B", "answer for B");
  assert.deepEqual(s.chats.A.messages, []);
  assert.deepEqual(s.chats.B.messages.map((m) => m.text), ["question from B", "answer for B"]);
  assert.equal(s.pendingId, null);
});

test("failure: error shown, no assistant message fabricated", () => {
  let s = startSend(initialState("A"), "A", "q");
  s = failSend(s, "A", "The tutor is temporarily unavailable.");
  assert.deepEqual(s.chats.A.messages, [{ role: "user", text: "q", failed: true }]);
  assert.equal(s.errors.A, "The tutor is temporarily unavailable.");
  assert.equal(s.pendingId, null);
  s = startSend(s, "A", "retry");
  assert.equal(s.errors.A, "");
});

test("bonus: removing a chat; removing the last one creates a fresh chat", () => {
  let s = newChat(initialState("A"), "B");
  s = removeChat(s, "B", "X");
  assert.deepEqual(s.order, ["A"]);
  assert.equal(s.activeId, "A");
  s = removeChat(s, "A", "X");
  assert.deepEqual(s.order, ["X"]);
  assert.equal(s.activeId, "X");
});

import { addServerConversations, setLoadedMessages } from "../src/chatState.js";

test("bonus: stored conversations are listed after a refresh and load their messages on demand", () => {
  let s = initialState("fresh");
  s = addServerConversations(s, [{ id: "c2", title: "Promises" }, { id: "c1", title: "Closures" }, { id: "fresh", title: "dup" }]);
  assert.deepEqual(s.order, ["fresh", "c2", "c1"]);
  assert.equal(s.chats.c2.loaded, false);
  assert.equal(s.chats.fresh.title, "New chat", "local chat not overwritten");
  s = setLoadedMessages(selectChat(s, "c1"), "c1", [{ role: "user", content: "q" }, { role: "assistant", content: "a" }]);
  assert.deepEqual(s.chats.c1.messages, [{ role: "user", text: "q" }, { role: "assistant", text: "a" }]);
  assert.equal(s.chats.c1.loaded, true);
});
