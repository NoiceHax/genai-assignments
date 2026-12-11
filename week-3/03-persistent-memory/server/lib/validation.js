import { HttpError } from "./httpError.js";

export const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/; // 1-100 letters, digits, hyphens or underscores
export const MAX_PROMPT = 4000;

export function requireConversationId(value) {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    throw new HttpError(400, "conversationId must be 1-100 letters, digits, hyphens or underscores.");
  }
  return value;
}

export function requirePrompt(value) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, "prompt must be a non-empty string.");
  if (value.trim().length > MAX_PROMPT) throw new HttpError(400, `prompt must be at most ${MAX_PROMPT} characters.`);
  return value.trim();
}
