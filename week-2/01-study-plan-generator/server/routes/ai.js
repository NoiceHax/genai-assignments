import { Router } from "express";

export function aiRouter(ai) {
  const router = Router();
  router.post("/chat", ai.chat);
  return router;
}
