import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { HttpError } from "../lib/httpError.js";
import { requireObjectId, validateSubmission } from "../lib/validation.js";

export async function createSubmission(req, res) {
  const data = validateSubmission(req.body);
  if (!(await Rubric.exists({ _id: data.rubricId }))) throw new HttpError(404, "Rubric not found.");
  res.status(201).json(await Submission.create(data));
}

export async function listSubmissions(req, res) {
  res.json(await Submission.find().populate("rubricId", "title").sort({ createdAt: -1 }).lean());
}

export async function listReviews(req, res) {
  const submissionId = requireObjectId(req.params.id, "id");
  if (!(await Submission.exists({ _id: submissionId }))) throw new HttpError(404, "Submission not found.");
  res.json(await Review.find({ submissionId }).sort({ createdAt: -1, _id: -1 }).lean());
}
