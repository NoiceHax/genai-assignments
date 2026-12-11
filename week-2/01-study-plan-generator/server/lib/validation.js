import mongoose from "mongoose";
import { HttpError } from "./httpError.js";

export const MAX_PLAN_CHARS = 50000; // same limit as StudyPlan.generatedPlan

export function requireObjectId(value, field) {
  if (typeof value !== "string" || !mongoose.isValidObjectId(value) || !/^[a-f\d]{24}$/i.test(value)) {
    throw new HttpError(400, `${field} must be a valid MongoDB ObjectId.`);
  }
  return value;
}

export function requireText(value, field, max) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `${field} must be a non-empty string.`);
  if (value.trim().length > max) throw new HttpError(400, `${field} must be at most ${max} characters.`);
  return value.trim();
}

// goalVersion is the goal's updatedAt as an ISO string, exactly as /preview returned it.
export function requireVersion(value) {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    throw new HttpError(400, "goalVersion must be the ISO timestamp returned by /api/plans/preview.");
  }
  return new Date(value).toISOString();
}

// Optional idempotency key from the preview (bonus). UUID-ish, bounded.
export function optionalPreviewId(value) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || !/^[A-Za-z0-9-]{8,100}$/.test(value)) {
    throw new HttpError(400, "previewId must be the identifier returned by /api/plans/preview.");
  }
  return value;
}
