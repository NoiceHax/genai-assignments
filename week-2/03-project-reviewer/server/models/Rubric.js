import mongoose from "mongoose";

const criterionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false },
);

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    criteria: { type: [criterionSchema], validate: (v) => v.length > 0 && v.length <= 12 },
    assignmentInstructions: { type: String, required: true, maxlength: 5000 },
  },
  { timestamps: true },
);

export default mongoose.model("Rubric", schema);
