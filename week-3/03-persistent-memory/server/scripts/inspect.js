// Print the stored synthetic records (for the "show database records" evidence). Usage: node scripts/inspect.js [conversationId]
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

await connectDB();
const filter = process.argv[2] ? { _id: process.argv[2] } : {};
for (const c of await Conversation.find(filter).sort({ updatedAt: -1 }).lean()) {
  const msgs = await Message.find({ conversationId: c._id }).sort({ createdAt: 1, _id: 1 }).lean();
  console.log(`\n${c._id}  "${c.title}"  created ${c.createdAt.toISOString()}  updated ${c.updatedAt.toISOString()}  (${msgs.length} messages)`);
  for (const m of msgs) console.log(`  ${m._id}  ${m.createdAt.toISOString()}  ${m.role.padEnd(9)} ${m.content.slice(0, 70).replace(/\s+/g, " ")}`);
}
await mongoose.disconnect();
