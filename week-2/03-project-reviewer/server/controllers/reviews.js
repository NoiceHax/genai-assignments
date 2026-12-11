import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { HttpError } from "../lib/httpError.js";
import { LIMITS, requireObjectId, requireText } from "../lib/validation.js";
import { draftReview } from "../services/reviewer.service.js";

export function createReviewController({ llm }) {
  // POST /api/submissions/:id/reviews -> 201 draft. The model only ever produces a DRAFT.
  // Generating again adds another draft for comparison; an approved review is never overwritten.
  async function generateDraft(req, res) {
    const submissionId = requireObjectId(req.params.id, "id");
    const submission = await Submission.findById(submissionId).lean();
    if (!submission) throw new HttpError(404, "Submission not found.");
    const rubric = await Rubric.findById(submission.rubricId).lean();
    if (!rubric) throw new HttpError(404, "The submission's rubric no longer exists.");

    let draftFeedback;
    try {
      draftFeedback = await draftReview(llm, rubric, submission);
    } catch (err) {
      console.error("Draft review: model call failed:", err?.message ?? err);
      throw new HttpError(502, "The AI reviewer is temporarily unavailable. No review was created.");
    }
    if (!draftFeedback) throw new HttpError(502, "The AI reviewer returned an empty draft. No review was created.");
    if (draftFeedback.length > LIMITS.feedback) throw new HttpError(502, "The AI reviewer returned a draft that is too long.");

    res.status(201).json(await Review.create({ submissionId, draftFeedback, status: "draft" }));
  }

  // PATCH /api/reviews/:id/approve { finalFeedback } -> 200. An explicit instructor action; no model call.
  async function approve(req, res) {
    const reviewId = requireObjectId(req.params.id, "id");
    const finalFeedback = requireText(req.body?.finalFeedback, "finalFeedback", LIMITS.feedback);

    const review = await Review.findById(reviewId).lean();
    if (!review) throw new HttpError(404, "Review not found.");
    if (review.status === "approved") throw new HttpError(409, "This review is already approved.");
    const otherApproved = await Review.exists({ submissionId: review.submissionId, status: "approved" });
    if (otherApproved) throw new HttpError(409, "This submission already has approved feedback.");

    // Conditional update: only a draft can become approved, so two simultaneous approvals cannot both win.
    let approved;
    try {
      approved = await Review.findOneAndUpdate(
        { _id: reviewId, status: "draft" },
        { $set: { status: "approved", finalFeedback, approvedAt: new Date() } },
        { returnDocument: "after", runValidators: true },
      );
    } catch (err) {
      if (err?.code === 11000) throw new HttpError(409, "This submission already has approved feedback.");
      throw err;
    }
    if (!approved) throw new HttpError(409, "This review is already approved.");
    await Submission.updateOne({ _id: review.submissionId }, { $set: { status: "reviewed" } });
    res.json(approved);
  }

  return { generateDraft, approve };
}
