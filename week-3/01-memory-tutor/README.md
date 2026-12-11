# Memory-Enabled Coding Tutor (Week 3, Assignment 01)

An Express + LangChain Gemini tutor that shows, step by step, why the **application** has to manage conversation history. All three milestones are kept and can be selected with `MEMORY_MODE`:

| Milestone | File | Behaviour |
| --- | --- | --- |
| 1 · stateless | `services/memory/stateless.js` | The model sees only the system prompt and the current question. Follow-ups fail. |
| 2 · array (unsafe demo) | `services/memory/array.js` | One module-level array for everyone. Chat B sees chat A, and clearing one chat clears all. |
| 3 · map (default) | `services/memory/map.js` | `Map<conversationId, messages[]>`. Isolated per ID; lost on restart. |

## Run
```bash
npm install                                         # repo root
cp week-3/01-memory-tutor/server/.env.example week-3/01-memory-tutor/server/.env
npm run dev -w w3-01-memory-tutor-server            # :8101, map memory, TRACE=1 prints model inputs
MEMORY_MODE=stateless npm start -w w3-01-memory-tutor-server
MEMORY_MODE=array     npm start -w w3-01-memory-tutor-server
npm test    -w w3-01-memory-tutor-server
npm run trace -w w3-01-memory-tutor-server          # writes evidence/trace.md (offline)
```

## API
`POST /api/tutor/chat` `{ "conversationId": "chat-1", "prompt": "..." }` → **200** `{ "conversationId": "chat-1", "response": "..." }`
`DELETE /api/tutor/conversations/:id` → **204**. Reusing the ID afterwards starts with an empty history.

400: ID not 1-100 letters/digits/`-`/`_`, or the prompt is missing, blank or over 4,000 characters (model not called) · 502: provider failure or empty answer (history unchanged).

## How a turn works (`controllers/tutor.js`, `services/tutor.service.js`)
1. Validate the ID and prompt.
2. Read a **copy** of this ID's history. The current prompt is **not** stored yet.
3. Build `[system, ...history (user/assistant in order), current user prompt]`, so the prompt appears exactly once.
4. Call the model. On an error or empty text return 502, and the history is untouched.
5. Only now append the user + assistant pair.

## Evidence
- `evidence/trace.md` holds the sanitized model input (roles + first 60 characters) for every milestone. It is produced offline by `npm run trace` with a stand-in model that can only "know" what it is sent. It shows: stateless forgets; the array leaks A's language into B (B answers *Python* but its input contains A's JavaScript turn); the map isolates A and B, clearing A leaves B intact, and invalid input gets 400.
- With a real key, run the server with `TRACE=1` and the acceptance table below in Postman. The terminal prints the same trace lines for real Gemini calls. Use synthetic messages only.

| Scenario | Expected | Automated test |
| --- | --- | --- |
| Chat A: JavaScript → ask | recalls JavaScript | `map: chat A recalls JavaScript, chat B recalls Python` |
| Chat B: Python → ask | recalls Python, not A | same |
| "Simplify the previous example" | uses previous assistant message | `follow-up 'previous example'` |
| Clear A | A starts empty | `clear A -> 204 ...` |
| B after clearing A | unaffected | same |
| Restart backend | histories gone | `restart: a new process (new Map) has no history` |
| Missing ID / empty prompt | 400 | `invalid id or prompt -> 400` |
| Model failure | successful history unchanged | `model failure or empty answer -> 502 and history unchanged` |

Bonus: `test/memory.unit.test.js` holds dependency-free unit tests for the memory services (`node:test`).

## Limitations (on purpose, for this milestone)
- **An ID is not authentication.** Anyone who sends `chat-A` reads and extends chat A's context. IDs only partition history.
- **RAM only.** The Map lives in the Node process, so a restart or crash loses every conversation, and two server instances would not share it (Assignment 03 fixes this with MongoDB).
- **Unbounded growth.** Every turn adds two messages and nothing is evicted. Memory use grows, and eventually requests exceed the model's context window and cost more. Sliding windows and summaries come in a later class.
- **Concurrent turns.** Two simultaneous requests on one ID both read the same history, and their pairs are appended in completion order.
