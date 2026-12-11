// Two synthetic profiles at different levels, for comparing question difficulty.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import InterviewProfile from "../models/InterviewProfile.js";

await connectDB();
const profiles = await InterviewProfile.create([
  { role: "Frontend Developer", experienceLevel: "Intermediate", topics: ["JavaScript", "React", "browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Beginner", topics: ["JavaScript", "React", "browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Advanced", topics: ["JavaScript", "React", "browser APIs"] },
]);
for (const p of profiles) console.log("Seeded", p.experienceLevel, p._id.toString());
await mongoose.disconnect();
