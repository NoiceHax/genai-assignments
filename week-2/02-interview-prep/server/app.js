import express from "express";
import cors from "cors";
import { createProfile, listProfiles, listReviews, listPracticeSets } from "./controllers/profiles.js";
import { createPracticeController } from "./controllers/practice.js";
import { HttpError } from "./lib/httpError.js";

export function createApp({ llm, clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5174" }) {
  const practice = createPracticeController({ llm });
  const app = express();
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "50kb" }));

  app.get("/", (req, res) => res.json({ message: "Interview prep API is running" }));
  app.route("/api/profiles").get(listProfiles).post(createProfile);
  app.get("/api/profiles/:id/reviews", listReviews);
  app.get("/api/profiles/:id/practice-sets", listPracticeSets);
  app.post("/api/practice/generate", practice.generate);
  app.post("/api/practice/review", practice.review);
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
