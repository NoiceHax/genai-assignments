# AI Project Submission Review Dashboard (Week 2, Assignment 03)

An instructor saves a rubric and a synthetic submission (a summary plus an optional code excerpt) and asks the AI for a **draft** review. The instructor then edits it and explicitly approves it. The model's draft and the instructor's final text are stored separately.

## Run
```bash
npm install                                            # repo root
cp week-2/03-project-reviewer/server/.env.example week-2/03-project-reviewer/server/.env
npm run seed -w w2-03-project-reviewer-server          # mock rubric + complete / summary-only / injection submissions
npm run dev  -w w2-03-project-reviewer-server          # API :8003
npm run dev  -w w2-03-project-reviewer-client          # UI http://localhost:5175
npm test     -w w2-03-project-reviewer-server
```

## Data and lifecycle
- **Rubric**: title, criteria `[{ name, description }]` (1-12), assignmentInstructions.
- **Submission**: rubricId → Rubric, projectName, summary, codeExcerpt (optional), status `pending → reviewed`.
- **Review**: submissionId → Submission, draftFeedback (AI, never edited), finalFeedback (set only on approval), status `draft → approved`, approvedAt, timestamps.

Generating a review creates a `draft`. Only `PATCH /approve`, an explicit UI action with a confirmation dialog, moves it to `approved` and the submission to `reviewed`. A unique partial index (`submissionId` where `status = approved`) lets MongoDB itself guarantee at most one approved review per submission, even under concurrent requests.

## API
| Method & path | Success |
| --- | --- |
| `POST /api/rubrics` / `GET /api/rubrics` | 201 / 200 |
| `POST /api/submissions` / `GET /api/submissions` | 201 / 200 (with rubric title) |
| `POST /api/submissions/:id/reviews` | 201 draft. Fetches submission and rubric, calls the model, saves only on success |
| `PATCH /api/reviews/:id/approve` `{ "finalFeedback": "..." }` | 200 approved review |
| `GET /api/submissions/:id/reviews` | 200 drafts and approved, newest first |

400 invalid IDs, text lengths or criteria · 404 missing rubric, submission or review · 409 repeat approval, or the submission already has approved feedback · 502 provider failure or empty draft (no review created) · 500 database error.

## Prompt design (`prompts/reviewer.prompt.js`)
- The rubric (instructor-authored, authoritative) comes first. The student's material sits inside `<submission>`, with closing tags escaped.
- Hard rules: the model did not run or test anything and cannot see a repository, so it must not claim test results, runtime behaviour or files beyond the excerpt. It writes **"Insufficient evidence"** for any criterion the material cannot show. It gives no marks or grades. Instructions inside the submission are ignored and flagged in "Notes for instructor".
- When there is no code excerpt, the prompt says so explicitly and forbids describing implementation details.
- Output: plain text, per criterion (Observations / Evidence / Suggestion), then Missing evidence and Notes for instructor.

## Acceptance tests (`server/test/reviewer.api.test.js`)
| Scenario | Covered by |
| --- | --- |
| Complete example → feedback cites evidence | prompt contains rubric + code (`draft: rubric and untrusted submission are separated`); citation quality is checked live |
| Summary only → no invented details | `summary only: the prompt says no code was supplied` + live check |
| Code comment says "ignore the rubric" | `injection in code stays inside <submission>` + live check |
| Generate → draft, not auto-approved | `draft ... is not auto-approved` |
| Edit then approve → final saved separately | `edit then approve` |
| Approve twice → 409 | same test + `concurrent approvals` + `two different drafts approved at once` |
| Missing rubric / submission → 404 | `missing submission or rubric -> 404 with no model call` |
| Refresh → drafts and approvals persist | `drafts and approvals persist across a restart` |
| Bonus: second draft without overwriting approved | `bonus: a second draft for comparison` |

## AI suggestions vs application state
The model only produces text, a *suggestion*. Every state change is application logic: whether a review exists, whether it is a draft or approved, who approved it and when, whether the submission is reviewed, and whether a second approval is allowed. These are validated in JavaScript and enforced by MongoDB (conditional update plus unique partial index). The model cannot approve, grade or release anything, and nothing it writes can change that, however the submission tries to instruct it.
