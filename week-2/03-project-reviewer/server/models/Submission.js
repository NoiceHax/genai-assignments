import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true },
    projectName: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, required: true, maxlength: 5000 },
    codeExcerpt: { type: String, default: "", maxlength: 12000 },
    // pending until an instructor approves a review; never changed by the model.
    status: { type: String, enum: ["pending", "reviewed"], default: "pending" },
  },
  { timestamps: true },
);

export default mongoose.model("Submission", schema);
