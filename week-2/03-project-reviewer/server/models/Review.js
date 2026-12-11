import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    draftFeedback: { type: String, required: true, maxlength: 20000 }, // AI output, never edited
    finalFeedback: { type: String, maxlength: 20000 }, // instructor text, set only on approval
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: { type: Date },
  },
  { timestamps: true },
);
// At most one approved review per submission, enforced by MongoDB even under concurrent requests.
schema.index({ submissionId: 1 }, { unique: true, partialFilterExpression: { status: "approved" }, name: "one_approved_per_submission" });

export default mongoose.model("Review", schema);
