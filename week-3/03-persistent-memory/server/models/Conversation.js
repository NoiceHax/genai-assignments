import mongoose from "mongoose";

// _id IS the client's conversation ID (a string such as a UUID), not an ObjectId.
const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true, match: /^[A-Za-z0-9_-]{1,100}$/ },
    title: { type: String, required: true, maxlength: 100 }, // first prompt, set once on insert
  },
  { timestamps: true },
);
schema.index({ updatedAt: -1 });

export default mongoose.model("Conversation", schema);
