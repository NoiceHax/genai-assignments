import { randomUUID } from "node:crypto";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { HttpError } from "../lib/httpError.js";
import { planWindow } from "../lib/planWindow.js";
import { MAX_PLAN_CHARS, optionalPreviewId, requireObjectId, requireText, requireVersion } from "../lib/validation.js";
import { generateStudyPlan } from "../services/planner.service.js";
import { invokeText } from "../services/llm.service.js";
import { STUDY_ASSISTANT_SYSTEM_PROMPT } from "../prompts/ChatSystemPrompt.js";

// `llm` and `now` are injected so the controllers can be tested without Gemini or a real clock.
export function createAiController({ llm, now = () => new Date() }) {
  // Load the goal from MongoDB and check its dates. Client-supplied hours/deadline are never used.
  async function loadGoalAndWindow(goalId) {
    const goal = await StudyGoal.findById(goalId).lean();
    if (!goal) throw new HttpError(404, "Study goal not found.");
    const window = planWindow(goal, now());
    if (!window.ok) throw new HttpError(400, window.error);
    return { goal, window };
  }

  // POST /api/plans/preview  { goalId } -> 200 preview. Writes NOTHING to the database.
  async function previewPlan(req, res) {
    const goalId = requireObjectId(req.body?.goalId, "goalId");
    const { goal, window } = await loadGoalAndWindow(goalId);

    let generatedPlan;
    try {
      generatedPlan = await generateStudyPlan(llm, goal, window, now());
    } catch (err) {
      console.error("Plan preview: model call failed:", err?.message ?? err);
      throw new HttpError(502, "The AI planner is temporarily unavailable. Please try again.");
    }
    if (!generatedPlan) throw new HttpError(502, "The AI planner returned an empty plan. Please try again.");
    if (generatedPlan.length > MAX_PLAN_CHARS) throw new HttpError(502, "The AI planner returned a plan that is too long.");

    res.json({
      goalId,
      days: window.days,
      availableHours: window.availableHours,
      goalVersion: new Date(goal.updatedAt).toISOString(),
      previewId: randomUUID(),
      generatedPlan,
    });
  }

  // POST /api/plans/confirm { goalId, goalVersion, generatedPlan, previewId? } -> 201 saved plan.
  // Saves the student-approved (possibly edited) draft. Gemini is NOT called again.
  async function confirmPlan(req, res) {
    const body = req.body ?? {};
    const goalId = requireObjectId(body.goalId, "goalId");
    const goalVersion = requireVersion(body.goalVersion);
    const generatedPlan = requireText(body.generatedPlan, "generatedPlan", MAX_PLAN_CHARS);
    const previewId = optionalPreviewId(body.previewId);

    const goal = await StudyGoal.findById(goalId).lean();
    if (!goal) throw new HttpError(404, "Study goal not found.");
    if (new Date(goal.updatedAt).toISOString() !== goalVersion) {
      throw new HttpError(409, "This goal changed after the preview was generated. Generate a new preview.");
    }
    const window = planWindow(goal, now()); // the date may have moved on since the preview
    if (!window.ok) throw new HttpError(400, window.error);

    // Bonus: the same preview confirmed twice returns the plan that already exists.
    if (previewId) {
      const existing = await StudyPlan.findOne({ previewId });
      if (existing) return sameGoalOr409(existing, goalId, res);
    }

    try {
      const plan = await StudyPlan.create({
        goalId,
        title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
        generatedPlan,
        source: "ai",
        previewId,
        tasks: [],
      });
      return res.status(201).json(plan);
    } catch (err) {
      if (err?.code === 11000 && previewId) {
        // Two confirms raced: the unique index let exactly one through.
        return sameGoalOr409(await StudyPlan.findOne({ previewId }), goalId, res);
      }
      throw err;
    }
  }

  function sameGoalOr409(plan, goalId, res) {
    if (String(plan.goalId) !== goalId) throw new HttpError(409, "previewId already belongs to another goal's plan.");
    return res.status(200).json(plan);
  }

  // POST /api/ai/chat { prompt } -> { response }. Stateless (Class 3): each question stands alone.
  async function chat(req, res) {
    const prompt = requireText(req.body?.prompt, "prompt", 4000);
    let answer;
    try {
      answer = await invokeText(llm, [
        { role: "system", content: STUDY_ASSISTANT_SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ]);
    } catch (err) {
      console.error("Chat: model call failed:", err?.message ?? err);
      throw new HttpError(502, "AI service failed. Please try again.");
    }
    if (!answer) throw new HttpError(502, "The assistant returned an empty answer. Please try again.");
    res.json({ response: answer });
  }

  return { previewPlan, confirmPlan, chat };
}
