import { Router } from "express";
import { listPlans, getPlan, createPlan, updatePlan, deletePlan } from "../controllers/plans.js";

export function plansRouter(ai) {
  const router = Router();
  router.post("/preview", ai.previewPlan); // generate only, never saves
  router.post("/confirm", ai.confirmPlan); // save an approved draft, never calls the model
  router.route("/").get(listPlans).post(createPlan);
  router.route("/:id").get(getPlan).patch(updatePlan).delete(deletePlan);
  return router;
}
