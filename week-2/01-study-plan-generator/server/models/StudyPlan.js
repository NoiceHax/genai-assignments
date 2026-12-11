import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 500 },
  completed: { type: Boolean, default: false },
});

const schema = new mongoose.Schema(
  {
    goalId: { type: mongoose.Schema.Types.ObjectId, ref: "StudyGoal", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    generatedPlan: { type: String, default: "", maxlength: 50000 },
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    // Bonus: the preview this plan was confirmed from. Unique, so a double-click cannot save twice.
    previewId: { type: String },
    tasks: [taskSchema],
  },
  { timestamps: true },
);
schema.index({ previewId: 1 }, { unique: true, sparse: true });

export default mongoose.model("StudyPlan", schema);
