import React, { useState } from "react";
import { sendPrompt, clearServerHistory } from "./api.js";
import { initialState, newChat, selectChat, startSend, receiveReply, failSend, removeChat } from "./chatState.js";

export default function App() {
  // Lazy initializer: ONE id for the first chat, created once, not on every render or request.
  const [state, setState] = useState(() => initialState(crypto.randomUUID()));
  const [prompt, setPrompt] = useState("");

  const active = state.chats[state.activeId];
  const pending = Boolean(state.pendingId);
  const error = state.errors[state.activeId];

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || pending) return;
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
        <footer>Chats live only in this tab. Refresh = gone.</footer>
      </aside>
      <main>
        <h1>{active.title}</h1>
        <p>
          <small>Conversation ID: <code>{active.id}</code></small>
        </p>
        <section className="panel chat">
          <div className="messages">
            {active.messages.length ? (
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
              <button disabled={pending || !prompt.trim()}>{pending ? "Waiting…" : "Send"}</button>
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
