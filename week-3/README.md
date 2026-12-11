# Week 3: Conversation memory

The assignments build on each other. Each milestone is its own folder, so each can be evaluated independently:

| # | Folder | Milestone | Ports |
| --- | --- | --- | --- |
| 01 | [`01-memory-tutor`](01-memory-tutor/README.md) | stateless → global array (unsafe demo) → `Map` per conversation ID | API :8101 |
| 02 | [`02-multi-chat-ui`](02-multi-chat-ui/README.md) | React New Chat / switching with UUIDs, replies routed to the originating chat | UI :5176 → :8101 |
| 03 | [`03-persistent-memory`](03-persistent-memory/README.md) | MongoDB Conversation + Message models, upsert, history GET routes, bonus reopen-after-refresh UI | API :8103, UI :5177 |

Common rules followed: plain JavaScript memory (no memory library); the system prompt is kept separate from history; previous user and assistant messages are passed explicitly; the current prompt appears exactly once; IDs are 1-100 letters, digits, `-` or `_`; history is written only after a successful, non-empty answer; synthetic data only. IDs partition history but are **not** authentication.

`npm run test:week3` runs everything offline. `npm run trace -w w3-01-memory-tutor-server` regenerates the model-input trace in `01-memory-tutor/server/evidence/trace.md`.
