# Persistent AI Conversation History (Week 3, Assignment 03)

The Assignment 01 tutor with the Map replaced by MongoDB, so conversations survive a server restart. It adds a small history API, and (bonus) a chat client that reopens saved chats after a browser refresh. The chat contract is unchanged.

## Run
```bash
npm install                                             # repo root
cp week-3/03-persistent-memory/server/.env.example week-3/03-persistent-memory/server/.env   # MONGO_URI + Gemini
npm run dev -w w3-03-persistent-memory-server           # :8103
npm run dev -w w3-03-persistent-chat-client             # http://localhost:5177 (bonus UI)
npm test    -w w3-03-persistent-memory-server           # in-memory MongoDB, no Atlas needed
node week-3/03-persistent-memory/server/scripts/inspect.js [conversationId]   # print stored records
```

## Models
| Collection | Fields |
| --- | --- |
| Conversation | `_id` (string conversation ID), `title` (first prompt, max 100 chars, set once), `createdAt`, `updatedAt` |
| Message | `_id` (ObjectId), `conversationId` (string reference), `role` (`user`/`assistant`), `content`, timestamps |

Index `{ conversationId: 1, createdAt: 1, _id: 1 }` serves "this conversation's messages in order". `conversationId` is a plain string reference: MongoDB does not enforce it like a foreign key.

## API
| Method & path | Response |
| --- | --- |
| `POST /api/tutor/chat` `{ conversationId, prompt }` | 200 `{ conversationId, response }` (unchanged) |
| `GET /api/conversations` | 200 `[{ id, title, updatedAt }]`, most recently updated first |
| `GET /api/conversations/:id/messages` | 200 `{ conversationId, messages: [{ role, content }] }` in order; 404 unknown |
| `DELETE /api/tutor/conversations/:id` | 204 (deletes the conversation and its messages) |

400 invalid ID or prompt · 404 unknown conversation (GET messages) · 502 provider failure or empty answer · 500 database failure (read or write). The two GET routes are plain database queries with no model call.

## From the database to model messages (`services/history.service.js`)
```
Message.find({ conversationId })            // only this conversation
       .sort({ createdAt: 1, _id: 1 })        // chronological; _id breaks equal timestamps
       .select({ role: 1, content: 1, _id: 0 })
       .lean()                                // plain objects, not Mongoose documents
  → map to { role, content }
  → [ system, ...history, { role: "user", content: prompt } ]
```
Example records, synthetic (`scripts/inspect.js` prints this shape):
```
chat-1  "My preferred language is JavaScript."  created 2026-12-11T10:00:00.000Z  updated 2026-12-11T10:01:10.000Z  (4 messages)
  6759...a1  2026-12-11T10:00:00.000Z  user      My preferred language is JavaScript.
  6759...a2  2026-12-11T10:00:00.000Z  assistant Great, I'll use JavaScript examples...
  6759...b1  2026-12-11T10:01:10.000Z  user      Which language do I prefer?
  6759...b2  2026-12-11T10:01:10.000Z  assistant You told me you prefer JavaScript.
```

## The successful-turn write
After the model answers (and only then):
1. `Conversation.updateOne({ _id }, { $setOnInsert: { title } }, { upsert: true, timestamps: true })`. This creates the metadata on the first turn, keeps the original title afterwards, and bumps `updatedAt` every turn.
2. `Message.insertMany([user, assistant], { ordered: true })`.

Both writes are awaited before the response is sent, so the client never sees success for an unsaved turn. **This is not atomic.** If step 2 fails after step 1, the conversation row exists (possibly with a bumped `updatedAt`) but has no messages for this turn, and the client gets a 500 and can retry. A MongoDB transaction (replica set required) would make it all-or-nothing.

## Acceptance tests (`server/test/persistent.api.test.js`)
| Scenario | Expected | Test |
| --- | --- | --- |
| Fresh ID, first turn | 1 conversation, 2 messages | `fresh id, first turn` |
| Second turn, same ID | same metadata, 4 messages | `second turn, same id` |
| Restart and reuse ID | stored history informs reply | `restart the backend and reuse the id` |
| Different ID | no first-conversation messages in context | `different id -> no messages from the first conversation` |
| List | correct titles, latest first | `GET /api/conversations` |
| Read existing / unknown | ordered / 404 | `GET messages: ordered ..., 404 unknown, 400 invalid` |
| Provider failure | no new turn written | `provider failure or empty answer -> 502` |
| Database unavailable | controlled 500, no false success | `database unavailable -> controlled 500` |
| Extra | `_id` tie-breaker, only role/content sent to the model, compound index exists, title truncation | |

The Map-only tests stay in Assignment 01, which is unchanged, so both milestones can be evaluated independently.

## Bonus: chats reopen after refresh (`client/`)
This is the Assignment 02 client plus two calls: on load, `GET /api/conversations` fills the chat list; opening a stored chat fetches `GET /api/conversations/:id/messages` once.

## Remaining limitations
- **No ownership.** IDs are not authentication. Anyone who knows an ID can read it through the GET routes or continue it. This is a local, single-user classroom app with synthetic data, so do not deploy it publicly.
- **Concurrency.** Two simultaneous turns on one ID read the same history, and their messages interleave by insert time.
- **Unbounded history.** Every turn sends the whole conversation to the model, so cost and latency grow and long chats will eventually exceed the context window. There is no windowing or summarization yet (a later class).
- **Partial writes** are possible, as described above.
