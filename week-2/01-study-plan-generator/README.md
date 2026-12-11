# Personalized AI Study Plan Generator (Week 2, Assignment 01)

An extension of the class StudyPilot app (React + Vite, Express, Mongoose, LangChain Gemini). A student previews an AI plan for a saved goal, can edit it, and saves it only when happy. Preview and regenerate never write to MongoDB.

## Run
```bash
npm install                                    # once, at the repo root (npm workspaces)
cp week-2/01-study-plan-generator/server/.env.example week-2/01-study-plan-generator/server/.env   # MONGO_URI, GEMINI_API_KEY, GEMINI_MODEL
npm run seed  -w w2-01-studypilot-server       # synthetic React goal: Hooks, Routing, Redux; deadline today+4; 1.5 h/day; Beginner
npm run dev   -w w2-01-studypilot-server       # API on :8001
npm run dev   -w w2-01-studypilot-client       # UI on http://localhost:5173 (proxies /api to :8001)
npm test      -w w2-01-studypilot-server       # offline: in-memory MongoDB + scripted model
```

## API
`POST /api/plans/preview` `{ "goalId": "<ObjectId>" }` → **200**
```json
{ "goalId": "...", "days": 5, "availableHours": 7.5, "goalVersion": "<goal.updatedAt ISO>", "previewId": "<uuid>", "generatedPlan": "Day 1 (2026-12-11): ..." }
```
`POST /api/plans/confirm` `{ "goalId", "goalVersion", "generatedPlan", "previewId"? }` → **201** saved `StudyPlan` (`source: "ai"`). The model is **not** called again.

| Status | When |
| --- | --- |
| 400 | Malformed JSON, invalid ObjectId, past deadline, more than 30 days, blank plan or plan over 50,000 characters, bad `goalVersion`/`previewId` |
| 404 | Goal does not exist |
| 409 | Goal edited after the preview (`goalVersion` ≠ current `updatedAt`): generate a new preview |
| 502 | Gemini failed, or returned empty/oversized text. Nothing saved |
| 500 | Database failure. Generic message, nothing saved |
| 200 | Bonus: the same `previewId` confirmed again returns the plan that already exists (no duplicate) |

The old coupled `POST /api/plans/generate` (generate + save in one go) is replaced by preview + confirm. Goal and manual-plan CRUD are unchanged from the starter.

## What changed vs the starter
- `lib/planWindow.js`: inclusive UTC calendar days, the 30-day limit and the hour budget, in plain JavaScript and unit-tested without Gemini.
- `controllers/ai.js`: `previewPlan` (fetch goal, validate dates, generate, return, **no write**) and `confirmPlan` (validate draft, compare version, re-check the date, create).
- `prompts/GoalPrompt.js`: goal data inside `<goal>` as data; the app-calculated days, per-day and total hours, plus the exact date of each day; practice every day and revision at the end; plain text.
- `services/llm.service.js`: a reusable model created from `GEMINI_API_KEY`/`GEMINI_MODEL`, injected into the app so tests use a stand-in.
- `client/src/pages/AiPlanPanel.jsx`: select goal → Preview → (edit) → Save, with Regenerate and Discard. Loading, error and success states. The preview resets when the goal changes. Save is disabled if the goal's `updatedAt` no longer matches the preview.
- Bonus: `previewId` with a unique sparse index on `StudyPlan.previewId`. Double-clicks and concurrent confirms save exactly one plan.
- The chat endpoint is the stateless Class 3 version (validation, 502 on failure). Memory is Week 3.

## Acceptance tests (`server/test/`)
| Scenario | Result | Test |
| --- | --- | --- |
| Goal 4 days after today, 1.5 h/day | 5 days, 7.5 h | `planWindow.test.js`, `plans.api.test.js` |
| Deadline today | 1-day plan | both |
| Past deadline / over 30 days | 400, model never called | `past deadline or more than 30 days` |
| Preview and regenerate | 0 StudyPlan documents | `preview and regenerate create no StudyPlan documents` |
| Confirm preview | one plan, correct goalId, no 2nd model call | `confirm saves exactly one ai plan` |
| Goal edited after preview | 409 | `goal edited after preview` |
| Invalid / unknown id | 400 / 404 | `invalid id -> 400, unknown id -> 404` |
| Empty model answer | 502, nothing saved | `empty model answer or provider error` |
| Extra | client-supplied hours ignored; date re-checked on confirm; DB failure → 500; double confirm → 1 plan | |

Plan *quality* (sensible time allocations, practice and revision) depends on the live model. Check it by hand with your key. Record the request/response in Postman and count documents in Atlas before and after preview/confirm.

## Model vs application
The model writes the plan text. JavaScript decides everything that must be true: the number of days, the hour budget, the 30-day limit, past-deadline refusal, version checks, what gets saved and when. A prompt instruction such as "do not exceed 1.5 hours a day" is a request, not a guarantee: the model can still miscount or ignore it. That is why the budget is calculated in code, why the student reviews the draft, and why saving is a separate, validated step. The saved text is a **student-approved, editable draft**, not verified model output.
