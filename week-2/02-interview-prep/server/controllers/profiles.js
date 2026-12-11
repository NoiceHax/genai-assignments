import InterviewProfile from "../models/InterviewProfile.js";
import AnswerReview from "../models/AnswerReview.js";
import PracticeSet from "../models/PracticeSet.js";
import { HttpError } from "../lib/httpError.js";
import { requireObjectId, validateProfile } from "../lib/validation.js";

export async function createProfile(req, res) {
  res.status(201).json(await InterviewProfile.create(validateProfile(req.body)));
}

export async function listProfiles(req, res) {
  res.json(await InterviewProfile.find().sort({ createdAt: -1 }).lean());
}

async function requireProfile(id) {
  const profileId = requireObjectId(id, "id");
  if (!(await InterviewProfile.exists({ _id: profileId }))) throw new HttpError(404, "Interview profile not found.");
  return profileId;
}

export async function listReviews(req, res) {
  const profileId = await requireProfile(req.params.id);
  res.json(await AnswerReview.find({ profileId }).sort({ createdAt: -1, _id: -1 }).lean());
}

export async function listPracticeSets(req, res) {
  const profileId = await requireProfile(req.params.id);
  res.json(await PracticeSet.find({ profileId }).sort({ createdAt: -1, _id: -1 }).lean());
}
