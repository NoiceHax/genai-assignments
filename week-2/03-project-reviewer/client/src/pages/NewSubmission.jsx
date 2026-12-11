import React, { useState } from "react";
import { api } from "../services/api.js";

export default function NewSubmission({ rubrics, onCreated }) {
  const [form, setForm] = useState({ rubricId: "", projectName: "", summary: "", codeExcerpt: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/submissions", "POST", form);
      await onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>New submission</h1>
      <p>Use synthetic examples only: no real student work, names or secrets.</p>
      <section className="panel">
        <form onSubmit={submit}>
          <label>
            Rubric
            <select required value={form.rubricId} onChange={(e) => set("rubricId", e.target.value)}>
              <option value="">{rubrics.length ? "Select a rubric" : "Create a rubric first"}</option>
              {rubrics.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
            </select>
          </label>
          <label>Project name<input required maxLength={120} value={form.projectName} onChange={(e) => set("projectName", e.target.value)} /></label>
          <label>Student summary<textarea required maxLength={5000} value={form.summary} onChange={(e) => set("summary", e.target.value)} /></label>
          <label>Code excerpt (optional)<textarea className="tall code" maxLength={12000} value={form.codeExcerpt} onChange={(e) => set("codeExcerpt", e.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={busy}>{busy ? "Saving…" : "Save submission"}</button>
        </form>
      </section>
    </>
  );
}
