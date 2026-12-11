import mongoose from "mongoose";
import { HttpError } from "./httpError.js";

export const LIMITS = {
  title: 120, criterionName: 80, criterionDescription: 500, criteria: 12, instructions: 5000,
  projectName: 120, summary: 5000, codeExcerpt: 12000, feedback: 20000,
};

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

function optionalText(value, field, max) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new HttpError(400, `${field} must be a string.`);
  if (value.length > max) throw new HttpError(400, `${field} must be at most ${max} characters.`);
  return value.trim() ? value : "";
}

export function validateRubric(body = {}) {
  const title = requireText(body.title, "title", LIMITS.title);
  if (!Array.isArray(body.criteria) || body.criteria.length === 0) {
    throw new HttpError(400, "criteria must be a non-empty array of { name, description }.");
  }
  if (body.criteria.length > LIMITS.criteria) throw new HttpError(400, `At most ${LIMITS.criteria} criteria.`);
  const criteria = body.criteria.map((c, i) => ({
    name: requireText(c?.name, `criteria[${i}].name`, LIMITS.criterionName),
    description: requireText(c?.description, `criteria[${i}].description`, LIMITS.criterionDescription),
  }));
  const assignmentInstructions = requireText(body.assignmentInstructions, "assignmentInstructions", LIMITS.instructions);
  return { title, criteria, assignmentInstructions };
}

export function validateSubmission(body = {}) {
  return {
    rubricId: requireObjectId(body.rubricId, "rubricId"),
    projectName: requireText(body.projectName, "projectName", LIMITS.projectName),
    summary: requireText(body.summary, "summary", LIMITS.summary),
    codeExcerpt: optionalText(body.codeExcerpt, "codeExcerpt", LIMITS.codeExcerpt), // optional: summary-only is allowed
  };
}
