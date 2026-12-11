import { invokeText } from "./llm.service.js";
import { REVIEWER_SYSTEM_PROMPT, buildReviewPrompt } from "../prompts/reviewer.prompt.js";

export function draftReview(llm, rubric, submission) {
  return invokeText(llm, [
    { role: "system", content: REVIEWER_SYSTEM_PROMPT },
    { role: "user", content: buildReviewPrompt(rubric, submission) },
  ]);
}
