import { invokeText } from "./llm.service.js";
import { INTERVIEWER_SYSTEM_PROMPT, buildQuestionPrompt } from "../prompts/interviewer.prompt.js";
import { evaluatorSystemPrompt, buildReviewPrompt } from "../prompts/evaluator.prompt.js";

// Each call receives the saved profile explicitly. The model itself remembers nothing between calls.
export function generateQuestions(llm, profile, questionCount, rubric) {
  return invokeText(llm, [
    { role: "system", content: INTERVIEWER_SYSTEM_PROMPT },
    { role: "user", content: buildQuestionPrompt(profile, questionCount, rubric) },
  ]);
}

export function reviewAnswer(llm, profile, question, answer, rubric) {
  return invokeText(llm, [
    { role: "system", content: evaluatorSystemPrompt(rubric) },
    { role: "user", content: buildReviewPrompt(profile, question, answer) },
  ]);
}
