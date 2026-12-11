// Pure state transitions for the chat UI (no React, no network), so they can be unit tested with node:test.
// State: { order: [id], chats: { [id]: { id, title, messages: [{ role, text, failed? }] } },
//          activeId, pendingId, errors: { [id]: string } }

export const TITLE_LENGTH = 40;

const emptyChat = (id) => ({ id, title: "New chat", messages: [] });

export function initialState(id) {
  return { order: [id], chats: { [id]: emptyChat(id) }, activeId: id, pendingId: null, errors: {} };
}

// Each new chat gets its own id and an empty transcript. Blocked while a request is pending.
export function newChat(state, id) {
  if (state.pendingId) return state;
  return { ...state, order: [id, ...state.order], chats: { ...state.chats, [id]: emptyChat(id) }, activeId: id };
}

export function selectChat(state, id) {
  if (state.pendingId || !state.chats[id]) return state;
  return { ...state, activeId: id };
}

function updateChat(state, id, fn) {
  const chat = state.chats[id];
  return chat ? { ...state, chats: { ...state.chats, [id]: fn(chat) } } : state;
}

// The user's message is shown immediately in the ORIGINATING chat. The title is taken from the first message.
export function startSend(state, chatId, text) {
  const next = updateChat(state, chatId, (c) => ({
    ...c,
    title: c.messages.length ? c.title : text.slice(0, TITLE_LENGTH) + (text.length > TITLE_LENGTH ? "…" : ""),
    messages: [...c.messages, { role: "user", text }],
  }));
  return { ...next, pendingId: chatId, errors: { ...next.errors, [chatId]: "" } };
}

// The reply goes to the chat that sent the request, even if another chat is active now.
export function receiveReply(state, chatId, text) {
  const next = updateChat(state, chatId, (c) => ({ ...c, messages: [...c.messages, { role: "assistant", text }] }));
  return { ...next, pendingId: null };
}

// A failure is shown as an error. No assistant message is invented; the user's message is marked as failed.
export function failSend(state, chatId, message) {
  const next = updateChat(state, chatId, (c) => {
    const messages = [...c.messages];
    const last = messages.at(-1);
    if (last?.role === "user") messages[messages.length - 1] = { ...last, failed: true };
    return { ...c, messages };
  });
  return { ...next, pendingId: null, errors: { ...next.errors, [chatId]: message } };
}

// Bonus: remove a chat from the local list. If it was the last one, a fresh chat replaces it.
export function removeChat(state, id, freshId) {
  if (state.pendingId || !state.chats[id]) return state;
  const { [id]: _removed, ...chats } = state.chats;
  const { [id]: _err, ...errors } = state.errors;
  const order = state.order.filter((x) => x !== id);
  if (!order.length) return initialState(freshId);
  return { ...state, chats, errors, order, activeId: state.activeId === id ? order[0] : state.activeId };
}

// ---- Assignment 03 bonus: chats reopened from MongoDB after a refresh ----

// Merge the server's conversation list (newest first) under any local chats. Server chats start unloaded.
export function addServerConversations(state, conversations) {
  const chats = { ...state.chats };
  const order = [...state.order];
  for (const c of conversations) {
    if (chats[c.id]) continue;
    chats[c.id] = { id: c.id, title: c.title, messages: [], loaded: false };
    order.push(c.id);
  }
  return { ...state, chats, order };
}

// Replace a chat's transcript with the stored messages ({ role, content } from the API).
export function setLoadedMessages(state, id, messages) {
  const chat = state.chats[id];
  if (!chat) return state;
  return {
    ...state,
    chats: { ...state.chats, [id]: { ...chat, loaded: true, messages: messages.map((m) => ({ role: m.role, text: m.content })) } },
  };
}
