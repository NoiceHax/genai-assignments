import mongoose from "mongoose";
import { HttpError } from "./httpError.js";

export const LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const RUBRICS = ["conceptual", "coding"];
export const LIMITS = { role: 100, topic: 60, topics: 15, question: 1000, answer: 5000 };

export function requireObjectId(value, field) {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value) || !mongoose.isValidObjectId(value)) {
    throw new HttpError(400, `${field} must be a valid MongoDB ObjectId.`);
  }
  return value;
}

export function requireText(value, field, max) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `${field} must be a non-empty string.`);
  if (value.trim().length > max) throw new HttpError(400, `${field} must be at most ${max} characters.`);
  return value.trim();
}

export function validateProfile(body = {}) {
  const role = requireText(body.role, "role", LIMITS.role);
  const level = LEVELS.find((l) => l.toLowerCase() === String(body.experienceLevel ?? "").trim().toLowerCase());
  if (!level) throw new HttpError(400, `experienceLevel must be one of: ${LEVELS.join(", ")}.`);
  if (!Array.isArray(body.topics) || body.topics.length === 0) {
    throw new HttpError(400, "topics must be a non-empty array of strings.");
  }
  if (body.topics.length > LIMITS.topics) throw new HttpError(400, `At most ${LIMITS.topics} topics.`);
  const topics = [...new Set(body.topics.map((t) => requireText(t, "each topic", LIMITS.topic)))];
  return { role, experienceLevel: level, topics };
}

export function validateGenerate(body = {}) {
  const profileId = requireObjectId(body.profileId, "profileId");
  const questionCount = body.questionCount;
  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 10) {
    throw new HttpError(400, "questionCount must be a whole number from 1 to 10.");
  }
  return { profileId, questionCount, rubric: validateRubric(body.rubric) };
}

export function validateReview(body = {}) {
  return {
    profileId: requireObjectId(body.profileId, "profileId"),
    question: requireText(body.question, "question", LIMITS.question),
    answer: requireText(body.answer, "answer", LIMITS.answer),
    rubric: validateRubric(body.rubric),
  };
}

// Bonus: conceptual (default) or coding interview rubric.
function validateRubric(value) {
  if (value === undefined || value === null || value === "") return "conceptual";
  if (!RUBRICS.includes(value)) throw new HttpError(400, `rubric must be one of: ${RUBRICS.join(", ")}.`);
  return value;
}
