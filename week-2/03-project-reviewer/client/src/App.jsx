import React, { useEffect, useState } from "react";
import { api } from "./services/api.js";
import Dashboard from "./pages/Dashboard.jsx";
import Rubrics from "./pages/Rubrics.jsx";
import NewSubmission from "./pages/NewSubmission.jsx";

export default function App() {
  const [page, setPage] = useState("Review");
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [r, s] = await Promise.all([api("/rubrics"), api("/submissions")]);
      setRubrics(r);
      setSubmissions(s);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Review <span>Desk</span>
        </div>
        <small>TEACHING ASSISTANT</small>
        <nav>
          {["Review", "New submission", "Rubrics"].map((p) => (
            <button key={p} className={page === p ? "active" : ""} onClick={() => setPage(p)}>
              {p}
            </button>
          ))}
        </nav>
        <footer>Week 2 · Assignment 03</footer>
      </aside>
      <main>
        {error && (
          <div role="alert" className="error">
            {error}{" "}
            <button className="secondary" onClick={load}>Retry</button>
          </div>
        )}
        {page === "Review" && <Dashboard submissions={submissions} reload={load} />}
        {page === "New submission" && (
          <NewSubmission rubrics={rubrics} onCreated={async () => { await load(); setPage("Review"); }} />
        )}
        {page === "Rubrics" && <Rubrics rubrics={rubrics} onCreated={load} />}
      </main>
    </div>
  );
}
