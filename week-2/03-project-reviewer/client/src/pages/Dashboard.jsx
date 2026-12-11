import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function Dashboard({ submissions, reload }) {
  const [selectedId, setSelectedId] = useState("");
  const [reviews, setReviews] = useState([]);
  const [edits, setEdits] = useState({}); // reviewId -> instructor's edited text
  const [pending, setPending] = useState(""); // "" | "generate" | reviewId being approved
  const [error, setError] = useState("");

  const selected = submissions.find((s) => s._id === selectedId);
  const hasApproved = reviews.some((r) => r.status === "approved");

  async function loadReviews(id = selectedId) {
    if (!id) return setReviews([]);
    try {
      setReviews(await api(`/submissions/${id}/reviews`));
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    setError("");
    setEdits({});
    loadReviews(selectedId);
  }, [selectedId]);

  async function act(kind, fn) {
    setPending(kind);
    setError("");
    try {
      await fn();
      await Promise.all([loadReviews(), reload()]);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  const generate = () => act("generate", () => api(`/submissions/${selectedId}/reviews`, "POST"));
  const approve = (r) => {
    const finalFeedback = edits[r._id] ?? r.draftFeedback;
    if (!confirm("Approve this feedback for release? This cannot be undone.")) return;
    act(r._id, () => api(`/reviews/${r._id}/approve`, "PATCH", { finalFeedback }));
  };

  return (
    <>
      <h1>Submission reviews</h1>
      <section className="panel">
        <h2>Submissions</h2>
        {submissions.map((s) => (
          <div className="line" key={s._id}>
            <span>
              <strong>{s.projectName}</strong> <small>{s.rubricId?.title ?? "rubric missing"}</small>
            </span>
            <span>
              <span className="tag">{s.status}</span>{" "}
              <button className={s._id === selectedId ? "" : "secondary"} disabled={Boolean(pending)} onClick={() => setSelectedId(s._id)}>
                {s._id === selectedId ? "Selected" : "Open"}
              </button>
            </span>
          </div>
        ))}
        {!submissions.length && <p>No submissions yet.</p>}
      </section>

      {selected && (
        <section className="panel">
          <h2>{selected.projectName}</h2>
          <p className="notes">{selected.summary}</p>
          {selected.codeExcerpt ? <pre className="code">{selected.codeExcerpt}</pre> : <p><em>No code excerpt supplied.</em></p>}
          <div className="actions">
            <button disabled={Boolean(pending)} onClick={generate}>
              {pending === "generate" ? "Drafting…" : reviews.length ? "Generate another draft" : "Generate AI draft"}
            </button>
          </div>
          {pending === "generate" && <p role="status">The AI is drafting feedback. Nothing is approved automatically.</p>}
          {error && <p role="alert" className="error">{error}</p>}
        </section>
      )}

      {selected &&
        reviews.map((r) => (
          <section className="panel" key={r._id}>
            <span className="tag">{r.status === "approved" ? "Approved · released" : "AI draft · not released"}</span>{" "}
            <small>{new Date(r.createdAt).toLocaleString()}</small>
            {r.status === "approved" ? (
              <>
                <h2>Instructor-approved feedback</h2>
                <p className="notes">{r.finalFeedback}</p>
                <details>
                  <summary>Original AI draft</summary>
                  <p className="notes">{r.draftFeedback}</p>
                </details>
              </>
            ) : (
              <>
                <label>
                  Edit before approving (the AI draft itself is kept unchanged)
                  <textarea
                    className="plan-draft"
                    value={edits[r._id] ?? r.draftFeedback}
                    disabled={Boolean(pending)}
                    onChange={(e) => setEdits((m) => ({ ...m, [r._id]: e.target.value }))}
                  />
                </label>
                <div className="actions">
                  <button
                    disabled={Boolean(pending) || hasApproved || !(edits[r._id] ?? r.draftFeedback).trim()}
                    onClick={() => approve(r)}
                  >
                    {pending === r._id ? "Approving…" : "Approve & release"}
                  </button>
                  {hasApproved && <small>Another review is already approved. This draft is kept for comparison.</small>}
                </div>
              </>
            )}
          </section>
        ))}
    </>
  );
}
