import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    // A plain string reference to Conversation._id. MongoDB does NOT enforce it like a foreign key.
    conversationId: { type: String, required: true },
    role: { type: String, required: true, enum: ["user", "assistant"] },
    content: { type: String, required: true },
  },
  { timestamps: true },
);
// Serves "this conversation's messages in order"; _id breaks ties when createdAt is identical.
schema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export default mongoose.model("Message", schema);
