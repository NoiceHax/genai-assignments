# Week 2: Full-stack AI applications (MERN + LangChain Gemini)

| # | Folder | What it shows | API / UI |
| --- | --- | --- | --- |
| 01 | [`01-study-plan-generator`](01-study-plan-generator/README.md) | StudyPilot extension: preview → approve → save, deterministic date/hour budget, stale-preview 409 | :8001 / :5173 |
| 02 | [`02-interview-prep`](02-interview-prep/README.md) | Two AI services (interviewer, evaluator) over saved profiles, persisted feedback history | :8002 / :5174 |
| 03 | [`03-project-reviewer`](03-project-reviewer/README.md) | Rubric-grounded draft reviews, explicit instructor approval, 409 on repeat approval | :8003 / :5175 |

Each app has `server/` (Express + Mongoose, `createApp({ llm })` for testing) and `client/` (React + Vite). Model config, prompts, services, controllers and models are separate files. Secrets live only in `server/.env` (see `.env.example`).

`npm run test:week2` runs every Week 2 test offline against a real in-memory `mongod` (mongodb-memory-server) with a scripted stand-in model. Those tests prove the validation, persistence and status codes. The quality of Gemini's wording still has to be checked live with your own key and screenshots.
