import express from "express";
import cors from "cors";
import goals from "./routes/goals.js";
import { plansRouter } from "./routes/plans.js";
import { aiRouter } from "./routes/ai.js";
import { createAiController } from "./controllers/ai.js";
import { HttpError } from "./lib/httpError.js";

export function createApp({ llm, now, clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173" }) {
  const ai = createAiController({ llm, now });
  const app = express();
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/", (req, res) => res.json({ message: "StudyPilot API is running" }));
  app.use("/api/goals", goals);
  app.use("/api/plans", plansRouter(ai));
  app.use("/api/ai", aiRouter(ai));
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));

  // 400 for bad input, the HttpError's own status, otherwise a generic 500 (database/server failure).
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
