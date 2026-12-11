import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { requireObjectId } from "../lib/validation.js";

function fields(body = {}) {
  const { subject, topics, deadline, hoursPerDay, proficiency, status } = body;
  return Object.fromEntries(
    Object.entries({ subject, topics, deadline, hoursPerDay, proficiency, status }).filter(([, v]) => v !== undefined),
  );
}

export async function listGoals(req, res) {
  res.json(await StudyGoal.find().sort({ createdAt: -1 }));
}

export async function createGoal(req, res) {
  res.status(201).json(await StudyGoal.create(fields(req.body)));
}

// Any edit bumps updatedAt, which is what makes an older AI preview stale (409 on confirm).
export async function updateGoal(req, res) {
  const id = requireObjectId(req.params.id, "id");
  const goal = await StudyGoal.findByIdAndUpdate(id, fields(req.body), { returnDocument: "after", runValidators: true });
  if (!goal) return res.status(404).json({ error: "Goal not found" });
  res.json(goal);
}

export async function deleteGoal(req, res) {
  const id = requireObjectId(req.params.id, "id");
  if (await StudyPlan.exists({ goalId: id })) return res.status(409).json({ error: "Delete associated plans first" });
  const goal = await StudyGoal.findByIdAndDelete(id);
  if (!goal) return res.status(404).json({ error: "Goal not found" });
  res.status(204).end();
}
