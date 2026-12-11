import { invokeText } from "./llm.service.js";
import { STUDY_PLANNER_SYSTEM_PROMPT, buildStudyPlannerPrompt } from "../prompts/GoalPrompt.js";

// Generate (but never save) a plan. Returns "" when the model answers with nothing.
export async function generateStudyPlan(llm, goal, window, now = new Date()) {
  return invokeText(llm, [
    { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
    { role: "user", content: buildStudyPlannerPrompt(goal, window, now) },
  ]);
}
