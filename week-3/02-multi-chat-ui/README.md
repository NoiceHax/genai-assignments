# Multi-Conversation AI Chat UI (Week 3, Assignment 02)

A React (Vite) chat client for the Assignment 01 tutor. **New Chat** creates a separate conversation with its own UUID, and you can switch between chats while the page is open.

## Run
```bash
npm install                                       # repo root
npm run dev -w w3-01-memory-tutor-server          # backend :8101 (Map memory)
npm run dev -w w3-02-multi-chat-client            # http://localhost:5176, /api proxied to :8101
npm test    -w w3-02-multi-chat-client            # state-transition tests (no browser needed)
```
Pointing it at StudyPilot: set `VITE_API_TARGET=http://localhost:8001` and `VITE_CHAT_PATH=/ai/chat`.

## Contract
`POST /api/tutor/chat` `{ conversationId: "<UUID>", prompt }` → `{ conversationId, response }`.

## State design (`src/chatState.js`, pure functions, unit-tested)
- `chats`: `{ [id]: { id, title, messages } }`, `order`: list of IDs (newest first), `activeId`, `pendingId`, `errors[id]`.
- The first chat's ID comes from `crypto.randomUUID()` in a **lazy `useState` initializer**. Every other ID is created in the **New Chat** handler, never per request, so every message in a chat sends the same UUID.
- The visible transcript is derived from `chats[activeId]`.
- Title = the first message, truncated to 40 characters (no LLM call).
- `send` **captures `chatId` before `await`**. The reply is appended to that chat with an immutable update, even if the active chat changed.
- While a request is pending, New Chat, switching and Delete are disabled (belt and braces with the routing above).
- A failed request marks the user's message as *not answered* and shows the error. No assistant bubble is invented.
- Bonus: **Delete chat** removes the chat from the local list *and* calls `DELETE /api/tutor/conversations/:id` so the server forgets that ID's history. Local delete only affects this tab's UI state. The server delete affects what the model would see if that ID were reused.

## Acceptance tests
| Scenario | Expected | Where |
| --- | --- | --- |
| New chat A, two messages | same UUID in both requests | Network tab (ID shown under the title); `test/chatState.test.js` keeps one ID per chat |
| New chat B | new ID, blank transcript | `new chat gets its own id and a blank transcript` |
| Ask B about something only said in A | no A history supplied | backend isolation (Assignment 01 tests) + Network tab |
| Switch back to A | transcript restored; follow-ups use A's ID | `switching back restores A's transcript` |
| Switch during loading | blocked, and reply routed to origin | `switching and new chat are blocked while pending`, `a reply is routed to the originating chat` |
| Backend 502 | visible error, no fabricated reply | `failure: error shown, no assistant message fabricated` |
| Refresh | chat list disappears (no persistence claimed) | the footer says so; Assignment 03's client adds persistence |

For grading, take screenshots of the Network tab showing the `conversationId` of two requests in chat A and one in chat B.

## UI state vs server RAM vs model input
- **UI state** (React) is what this tab displays: every chat's transcript, including failed messages. It disappears on refresh.
- **Server RAM** (the Map in Assignment 01) holds only *successful* user/assistant pairs per ID. It survives a page refresh but not a server restart.
- **Model input** is built fresh for each request: system prompt + the server's stored history for *that one ID* + the current prompt. The model sees neither the UI nor other IDs.
