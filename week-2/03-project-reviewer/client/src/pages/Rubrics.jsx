import React, { useState } from "react";
import { api } from "../services/api.js";

const DEFAULT_CRITERIA = `Functionality: All CRUD operations work against MongoDB.
Validation: Input is validated before any write; invalid input gets HTTP 400.
Error handling: Missing records give 404; unexpected failures give a generic 500.
Code organization: Routes, controllers and models are separated.`;

// One criterion per line as "Name: description".
const parseCriteria = (text) =>
  text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(":");
    return i === -1 ? { name: l, description: "" } : { name: l.slice(0, i).trim(), description: l.slice(i + 1).trim() };
  });

export default function Rubrics({ rubrics, onCreated }) {
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/rubrics", "POST", { title, assignmentInstructions: instructions, criteria: parseCriteria(criteria) });
      setTitle("");
      setInstructions("");
      await onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Rubrics</h1>
      <section className="panel">
        <h2>New rubric</h2>
        <form onSubmit={submit}>
          <label>Title<input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Assignment instructions<textarea required value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label>
          <label>Criteria (one per line, "Name: description")<textarea className="tall" required value={criteria} onChange={(e) => setCriteria(e.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={busy}>{busy ? "Saving…" : "Save rubric"}</button>
        </form>
      </section>
      <div className="cards">
        {rubrics.map((r) => (
          <article key={r._id}>
            <h2>{r.title}</h2>
            <p className="notes">{r.assignmentInstructions}</p>
            <ul>{r.criteria.map((c) => <li key={c.name}><strong>{c.name}</strong>: {c.description}</li>)}</ul>
          </article>
        ))}
      </div>
    </>
  );
}
