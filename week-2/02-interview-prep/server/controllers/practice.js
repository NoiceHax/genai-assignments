import InterviewProfile from "../models/InterviewProfile.js";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";
import { HttpError } from "../lib/httpError.js";
import { validateGenerate, validateReview } from "../lib/validation.js";
import { generateQuestions, reviewAnswer } from "../services/interview.service.js";

export function createPracticeController({ llm }) {
  async function loadProfile(profileId) {
    const profile = await InterviewProfile.findById(profileId).lean();
    if (!profile) throw new HttpError(404, "Interview profile not found.");
    return profile;
  }

  // Call the model; any failure or empty text is a 502 and nothing gets saved.
  async function ai(label, run) {
    let text;
    try {
      text = await run();
    } catch (err) {
      console.error(`${label}: model call failed:`, err?.message ?? err);
      throw new HttpError(502, "The AI service is temporarily unavailable. Nothing was saved.");
    }
    if (!text) throw new HttpError(502, "The AI service returned an empty answer. Nothing was saved.");
    return text;
  }

  // POST /api/practice/generate { profileId, questionCount, rubric? } -> 201 PracticeSet
  async function generate(req, res) {
    const { profileId, questionCount, rubric } = validateGenerate(req.body);
    const profile = await loadProfile(profileId);
    const questionsText = await ai("Generate", () => generateQuestions(llm, profile, questionCount, rubric));
    const set = await PracticeSet.create({ profileId, questionCount, rubric, questionsText });
    res.status(201).json(set);
  }

  // POST /api/practice/review { profileId, question, answer, rubric? } -> 201 AnswerReview
  async function review(req, res) {
    const { profileId, question, answer, rubric } = validateReview(req.body);
    const profile = await loadProfile(profileId);
    const feedback = await ai("Review", () => reviewAnswer(llm, profile, question, answer, rubric));
    const saved = await AnswerReview.create({ profileId, rubric, question, answer, feedback });
    res.status(201).json(saved);
  }

  return { generate, review };
}
