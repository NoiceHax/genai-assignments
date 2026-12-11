import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";
import ProfilePicker from "./ProfilePicker.jsx";

// Everything here is read back from MongoDB, so it survives a page refresh or a server restart.
export default function History({ profiles, profileId, setProfileId }) {
  const [reviews, setReviews] = useState([]);
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([api(`/profiles/${profileId}/reviews`), api(`/profiles/${profileId}/practice-sets`)])
      .then(([r, s]) => {
        if (cancelled) return;
        setReviews(r);
        setSets(s);
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  return (
    <>
      <h1>Feedback history</h1>
      <section className="panel">
        <ProfilePicker profiles={profiles} profileId={profileId} setProfileId={setProfileId} />
      </section>
      {loading && <p role="status">Loading…</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <h2>Answer reviews ({reviews.length})</h2>
      <div className="cards">
        {reviews.map((r) => (
          <article key={r._id}>
            <span className="tag">{r.rubric}</span> <small>{new Date(r.createdAt).toLocaleString()}</small>
            <h2>{r.question}</h2>
            <p className="notes"><strong>Answer:</strong> {r.answer}</p>
            <p className="notes">{r.feedback}</p>
          </article>
        ))}
      </div>
      {!loading && !reviews.length && <p>No reviews for this profile yet.</p>}
      <h2>Practice sets ({sets.length})</h2>
      <div className="cards">
        {sets.map((s) => (
          <article key={s._id}>
            <span className="tag">{s.questionCount} questions · {s.rubric}</span> <small>{new Date(s.createdAt).toLocaleString()}</small>
            <p className="notes">{s.questionsText}</p>
          </article>
        ))}
      </div>
    </>
  );
}
