// Mock rubric and synthetic submissions (no real students, no secrets).
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import { MOCK_RUBRIC, mockSubmissions } from "./fixtures.js";

await connectDB();
const rubric = await Rubric.create(MOCK_RUBRIC);
const subs = await Submission.create(mockSubmissions(rubric._id));
console.log("Rubric", rubric._id.toString());
for (const s of subs) console.log("Submission", s.projectName, s._id.toString());
await mongoose.disconnect();
