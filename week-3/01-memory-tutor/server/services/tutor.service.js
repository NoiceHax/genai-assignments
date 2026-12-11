import { invokeText } from "./llm.service.js";
import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutor.prompt.js";

// system prompt, then this conversation's history in order, then the current prompt exactly once.
export function buildMessages(history, prompt) {
  return [{ role: "system", content: TUTOR_SYSTEM_PROMPT }, ...history, { role: "user", content: prompt }];
}

// Sanitized trace: roles and the first 60 characters only. Never keys, never whole conversations.
export function describeMessages(messages) {
  return messages
    .map((m) => (m.role === "system" ? "system(...)" : `${m.role}: "${m.content.slice(0, 60).replace(/\s+/g, " ")}${m.content.length > 60 ? "…" : ""}"`))
    .join(" | ");
}

export async function askTutor(llm, history, prompt, { trace, conversationId, mode } = {}) {
  const messages = buildMessages(history, prompt);
  if (trace) console.log(`[trace] mode=${mode} conv=${conversationId} model input (${messages.length}): ${describeMessages(messages)}`);
  return invokeText(llm, messages);
}
