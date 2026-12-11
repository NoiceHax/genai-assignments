import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

// Preview -> (edit) -> confirm. Preview and Regenerate never save; only "Save this plan" writes to MongoDB.
export default function AiPlanPanel({ goals, onSaved }) {
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState(null); // { days, availableHours, goalVersion, previewId, generatedPlan }
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("idle"); // idle | generating | saving
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const goal = goals.find((g) => g._id === goalId);
  // The goal was edited (here or in another tab) after this preview was made.
  const stale = Boolean(preview && goal && goal.updatedAt !== preview.goalVersion);

  function clearPreview() {
    setPreview(null);
    setDraft("");
    setError("");
  }

  // A preview belongs to one goal. Changing the selection throws it away.
  useEffect(() => {
    clearPreview();
    setSaved("");
  }, [goalId]);

  async function generate() {
    if (!goalId || status !== "idle") return;
    setStatus("generating");
    setError("");
    setSaved("");
    try {
      const data = await api("/plans/preview", "POST", { goalId });
      setPreview(data);
      setDraft(data.generatedPlan);
    } catch (e) {
      setError(e.message);
    } finally {
      setStatus("idle");
    }
  }

  async function confirm() {
    if (!preview || status !== "idle" || !draft.trim()) return;
    setStatus("saving");
    setError("");
    try {
      await api("/plans/confirm", "POST", {
        goalId,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: draft,
      });
      clearPreview();
      setSaved("Plan saved. You can see it in the list below.");
      await onSaved();
    } catch (e) {
      if (e.status === 409) clearPreview();
      setError(e.status === 409 ? `${e.message}` : e.message);
    } finally {
      setStatus("idle");
    }
  }

  const busy = status !== "idle";
  return (
    <section className="panel">
      <h2>✨ AI study plan</h2>
      <p>Generate a day-wise plan from a saved goal. Nothing is saved until you approve it.</p>
      <label>
        Study goal
        <select value={goalId} disabled={busy} onChange={(e) => setGoalId(e.target.value)}>
          <option value="">Select a goal</option>
          {goals.map((g) => (
            <option key={g._id} value={g._id}>
              {g.subject} · due {g.deadline.slice(0, 10)} · {g.hoursPerDay} h/day
            </option>
          ))}
        </select>
      </label>
      <div className="actions">
        <button type="button" disabled={!goalId || busy} onClick={generate}>
          {status === "generating" ? "Generating…" : preview ? "Regenerate preview" : "Preview plan"}
        </button>
        {preview && (
          <button type="button" className="secondary" disabled={busy} onClick={clearPreview}>
            Discard preview
          </button>
        )}
      </div>
      {status === "generating" && <p role="status">Asking the planner… this can take a few seconds.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {saved && <p role="status" className="success">{saved}</p>}
      {preview && (
        <>
          <p>
            <span className="tag">Preview · not saved</span> {preview.days} day{preview.days === 1 ? "" : "s"} ·{" "}
            {preview.availableHours} hours in total (calculated by the app from the saved goal)
          </p>
          {stale && (
            <p role="alert" className="error">
              This goal was edited after the preview was generated. Generate a new preview before saving.
            </p>
          )}
          <label>
            Draft (you can edit it before saving; the saved text is your approved version)
            <textarea className="plan-draft" value={draft} disabled={busy} onChange={(e) => setDraft(e.target.value)} />
          </label>
          <div className="actions">
            <button type="button" disabled={busy || stale || !draft.trim()} onClick={confirm}>
              {status === "saving" ? "Saving…" : "Save this plan"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
