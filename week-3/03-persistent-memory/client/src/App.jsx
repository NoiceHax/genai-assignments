import React, { useEffect, useState } from "react";
import { sendPrompt, clearServerHistory, listConversations, loadConversation } from "./api.js";
import {
  initialState, newChat, selectChat, startSend, receiveReply, failSend, removeChat,
  addServerConversations, setLoadedMessages,
} from "./chatState.js";

export default function App() {
  // Lazy initializer: ONE id for the first chat, created once, not on every render or request.
  const [state, setState] = useState(() => initialState(crypto.randomUUID()));
  const [prompt, setPrompt] = useState("");
  const [loadError, setLoadError] = useState("");

  // After a refresh, list the conversations stored in MongoDB.
  useEffect(() => {
    listConversations()
      .then((list) => setState((s) => addServerConversations(s, list)))
      .catch((e) => setLoadError(`Could not load saved chats: ${e.message}`));
  }, []);

  // Opening a stored chat fetches its messages once.
  useEffect(() => {
    const chat = state.chats[state.activeId];
    if (!chat || chat.loaded !== false) return;
    const id = chat.id;
    loadConversation(id)
      .then((data) => setState((s) => setLoadedMessages(s, id, data.messages)))
      .catch((e) => setLoadError(`Could not open chat: ${e.message}`));
  }, [state.activeId]);

  const active = state.chats[state.activeId];
  const pending = Boolean(state.pendingId);
  const notLoaded = active.loaded === false; // stored chat whose messages are still loading
  const error = state.errors[state.activeId];

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || pending || notLoaded) return;
    const chatId = state.activeId; // capture the originating chat BEFORE awaiting
    setPrompt("");
    setState((s) => startSend(s, chatId, text));
    try {
      const data = await sendPrompt(chatId, text);
      if (typeof data?.response !== "string" || !data.response.trim()) throw new Error("The tutor returned no answer.");
      setState((s) => receiveReply(s, chatId, data.response));
    } catch (err) {
      setState((s) => failSend(s, chatId, err.message));
    }
  }

  async function deleteChat(id) {
    if (pending || !confirm("Delete this chat? This also clears its history on the server.")) return;
    try {
      await clearServerHistory(id); // server: forget the history for this id
    } catch {
      // The local chat is still removed; the server copy is lost on restart anyway.
    }
    setState((s) => removeChat(s, id, crypto.randomUUID())); // local: remove it from the list
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Tutor <span>Chats</span>
        </div>
        <button onClick={() => setState((s) => newChat(s, crypto.randomUUID()))} disabled={pending}>
          + New Chat
        </button>
        <nav aria-label="Chats">
          {state.order.map((id) => (
            <button
              key={id}
              className={id === state.activeId ? "active" : ""}
              disabled={pending && id !== state.activeId}
              title={id}
              onClick={() => setState((s) => selectChat(s, id))}
            >
              {state.chats[id].title}
              {state.pendingId === id && " …"}
            </button>
          ))}
        </nav>
        <footer>Chats are saved in MongoDB and reopen after refresh.</footer>
      </aside>
      <main>
        {loadError && <p role="alert" className="error">{loadError}</p>}
        <h1>{active.title}</h1>
        <p>
          <small>Conversation ID: <code>{active.id}</code></small>
        </p>
        <section className="panel chat">
          <div className="messages">
            {active.loaded === false ? (
              <p role="status">Loading saved messages…</p>
            ) : active.messages.length ? (
              active.messages.map((m, i) => (
                <div className={`bubble ${m.role}${m.failed ? " failed" : ""}`} key={i}>
                  <strong>{m.role === "user" ? "You" : "Tutor"}</strong>
                  <p>{m.text}</p>
                  {m.failed && <small>Not answered: this message is not part of the server history.</small>}
                </div>
              ))
            ) : (
              <p>Ask a coding question to start this chat.</p>
            )}
            {state.pendingId === active.id && <p role="status">Tutor is thinking…</p>}
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <form onSubmit={send}>
            <label>
              Your question
              <textarea value={prompt} maxLength={4000} onChange={(e) => setPrompt(e.target.value)} />
            </label>
            <div className="actions">
              <button disabled={pending || notLoaded || !prompt.trim()}>{pending ? "Waiting…" : "Send"}</button>
              <button type="button" className="danger" disabled={pending} onClick={() => deleteChat(active.id)}>
                Delete chat
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
