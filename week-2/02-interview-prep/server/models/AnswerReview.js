import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    rubric: { type: String, enum: ["conceptual", "coding"], default: "conceptual" },
    question: { type: String, required: true, maxlength: 1000 },
    answer: { type: String, required: true, maxlength: 5000 },
    feedback: { type: String, required: true, maxlength: 20000 },
  },
  { timestamps: true },
);

export default mongoose.model("AnswerReview", schema);
