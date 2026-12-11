import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";
import ProfilePicker from "./ProfilePicker.jsx";

// Split "1. ...\n2. ..." into clickable questions. Display only: the saved text stays as the model wrote it.
const toQuestions = (text) =>
  text.split("\n").map((l) => l.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);

export default function Practice({ profiles, profileId, setProfileId }) {
  const [count, setCount] = useState(5);
  const [rubric, setRubric] = useState("conceptual");
  const [set, setSet] = useState(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [review, setReview] = useState(null);
  const [pending, setPending] = useState(""); // "" | "generate" | "review"
  const [error, setError] = useState("");

  // Results belong to one profile: clear them when the profile changes.
  useEffect(() => {
    setSet(null);
    setReview(null);
    setError("");
  }, [profileId]);

  async function call(kind, path, body, onOk) {
    setPending(kind);
    setError("");
    try {
      onOk(await api(path, "POST", body));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  const generate = (e) => {
    e.preventDefault();
    call("generate", "/practice/generate", { profileId, questionCount: Number(count), rubric }, setSet);
  };
  const submitAnswer = (e) => {
    e.preventDefault();
    setReview(null);
    call("review", "/practice/review", { profileId, question, answer, rubric }, setReview);
  };

  const busy = Boolean(pending);
  return (
    <>
      <h1>Practice</h1>
      <section className="panel">
        <form onSubmit={generate}>
          <ProfilePicker profiles={profiles} profileId={profileId} setProfileId={setProfileId} disabled={busy} />
          <div className="formgrid">
            <label>
              Number of questions (1–10)
              <input type="number" min="1" max="10" step="1" required value={count} onChange={(e) => setCount(e.target.value)} />
            </label>
            <label>
              Rubric
              <select value={rubric} onChange={(e) => setRubric(e.target.value)}>
                <option value="conceptual">Conceptual interview</option>
                <option value="coding">Coding interview</option>
              </select>
            </label>
          </div>
          <button disabled={!profileId || busy}>{pending === "generate" ? "Generating…" : "Generate questions"}</button>
        </form>
      </section>
      {error && <p role="alert" className="error">{error}</p>}
      {set && (
        <section className="panel">
          <h2>Questions <span className="tag">saved</span></h2>
          <p className="notes">{set.questionsText}</p>
          <div className="actions">
            {toQuestions(set.questionsText).map((q, i) => (
              <button key={i} type="button" className="secondary" onClick={() => setQuestion(q)}>
                Answer Q{i + 1}
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="panel">
        <h2>Get feedback on an answer</h2>
        <form onSubmit={submitAnswer}>
          <label>
            Question
            <textarea required maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)} />
          </label>
          <label>
            Your answer
            <textarea required maxLength={5000} className="tall" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          </label>
          <button disabled={!profileId || busy || !question.trim() || !answer.trim()}>
            {pending === "review" ? "Evaluating…" : "Evaluate answer"}
          </button>
        </form>
        {review && (
          <div className="bubble">
            <strong>Feedback ({review.rubric}) · saved</strong>
            <p>{review.feedback}</p>
          </div>
        )}
      </section>
    </>
  );
}
