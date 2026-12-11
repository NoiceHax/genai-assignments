// Seed the synthetic React goal from the assignment: deadline four calendar days after today (UTC).
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import StudyGoal from "../models/StudyGoal.js";

await connectDB();
const today = new Date();
const deadline = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 4));
const goal = await StudyGoal.create({
  subject: "React",
  topics: ["Hooks", "Routing", "Redux"],
  deadline,
  hoursPerDay: 1.5,
  proficiency: "Beginner",
});
console.log("Seeded goal", goal._id.toString(), "deadline", deadline.toISOString().slice(0, 10));
await mongoose.disconnect();
