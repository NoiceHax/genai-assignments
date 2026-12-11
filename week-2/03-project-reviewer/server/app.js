import express from "express";
import cors from "cors";
import { createRubric, listRubrics } from "./controllers/rubrics.js";
import { createSubmission, listSubmissions, listReviews } from "./controllers/submissions.js";
import { createReviewController } from "./controllers/reviews.js";
import { HttpError } from "./lib/httpError.js";

export function createApp({ llm, clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5175" }) {
  const reviews = createReviewController({ llm });
  const app = express();
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/", (req, res) => res.json({ message: "Project reviewer API is running" }));
  app.route("/api/rubrics").get(listRubrics).post(createRubric);
  app.route("/api/submissions").get(listSubmissions).post(createSubmission);
  app.route("/api/submissions/:id/reviews").get(listReviews).post(reviews.generateDraft);
  app.patch("/api/reviews/:id/approve", reviews.approve);
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));

  app.use((err, req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Request body is not valid JSON." });
    if (err?.type === "entity.too.large") return res.status(400).json({ error: "Request body is too large." });
    if (err?.name === "ValidationError" || err?.name === "CastError") return res.status(400).json({ error: err.message });
    console.error("Server error:", err?.name, err?.message);
    res.status(500).json({ error: "Server error. The database may be unavailable; nothing was saved." });
  });
  return app;
}
