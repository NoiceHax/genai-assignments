import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export const TITLE_LENGTH = 100;

// MongoDB-backed replacement for the Week 3 Map. Every method is async now.
export function createMongoHistory() {
  return {
    mode: "mongodb",

    // Only this conversation, oldest first, as plain { role, content } objects ready for the model.
    async getHistory(conversationId) {
      const docs = await Message.find({ conversationId })
        .sort({ createdAt: 1, _id: 1 })
        .select({ role: 1, content: 1, _id: 0 })
        .lean();
      return docs.map(({ role, content }) => ({ role, content }));
    },

    // Called only after a successful model answer. Two separate writes, NOT atomic:
    // 1. upsert metadata (title only on insert, updatedAt bumped every turn)
    // 2. insert the user + assistant pair (ordered, so the user message gets the smaller _id)
    // If step 2 fails, the conversation row exists without this turn's messages; the client gets a 500.
    async appendTurn(conversationId, userText, assistantText) {
      await Conversation.updateOne(
        { _id: conversationId },
        { $setOnInsert: { title: userText.slice(0, TITLE_LENGTH) } },
        { upsert: true, timestamps: true },
      );
      await Message.insertMany(
        [
          { conversationId, role: "user", content: userText },
          { conversationId, role: "assistant", content: assistantText },
        ],
        { ordered: true },
      );
    },

    async clear(conversationId) {
      await Message.deleteMany({ conversationId });
      await Conversation.deleteOne({ _id: conversationId });
    },

    async listConversations() {
      const docs = await Conversation.find().sort({ updatedAt: -1, _id: 1 }).select({ title: 1, updatedAt: 1 }).lean();
      return docs.map((c) => ({ id: c._id, title: c.title, updatedAt: c.updatedAt }));
    },

    // null when the conversation does not exist (-> 404).
    async getConversationMessages(conversationId) {
      if (!(await Conversation.exists({ _id: conversationId }))) return null;
      return this.getHistory(conversationId);
    },
  };
}
