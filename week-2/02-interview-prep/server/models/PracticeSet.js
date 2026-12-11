import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    questionCount: { type: Number, required: true, min: 1, max: 10 },
    rubric: { type: String, enum: ["conceptual", "coding"], default: "conceptual" },
    questionsText: { type: String, required: true, maxlength: 20000 },
  },
  { timestamps: true },
);

export default mongoose.model("PracticeSet", schema);
