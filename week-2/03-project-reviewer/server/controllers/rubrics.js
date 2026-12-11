import Rubric from "../models/Rubric.js";
import { validateRubric } from "../lib/validation.js";

export async function createRubric(req, res) {
  res.status(201).json(await Rubric.create(validateRubric(req.body)));
}

export async function listRubrics(req, res) {
  res.json(await Rubric.find().sort({ createdAt: -1 }).lean());
}
