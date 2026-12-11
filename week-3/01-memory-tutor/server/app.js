import express from "express";
import cors from "cors";
import { createTutorController } from "./controllers/tutor.js";
import { HttpError } from "./lib/httpError.js";

export function createApp({ llm, memory, trace = false, clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5176" }) {
  const tutor = createTutorController({ llm, memory, trace });
  const app = express();
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "20kb" }));

  app.get("/", (req, res) => res.json({ message: "Tutor API is running", memory: memory.mode }));
  app.post("/api/tutor/chat", tutor.chat);
  app.delete("/api/tutor/conversations/:id", tutor.clear);
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));

  app.use((err, req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Request body is not valid JSON." });
    if (err?.type === "entity.too.large") return res.status(400).json({ error: "Request body is too large." });
    console.error("Server error:", err?.message);
    res.status(500).json({ error: "Server error." });
  });
  return app;
}
