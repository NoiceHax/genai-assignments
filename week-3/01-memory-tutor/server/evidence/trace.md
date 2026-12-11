# Model-input trace (offline stand-in model, synthetic data)

## Milestone: stateless

- **chat-A** › "My preferred language is JavaScript." → 200 "Explanation #1: a closure keeps access to variables from where it was created."
  - model input: `system(...) | user: "My preferred language is JavaScript."`
- **chat-B** › "My preferred language is Python." → 200 "Explanation #2: a closure keeps access to variables from where it was created."
  - model input: `system(...) | user: "My preferred language is Python."`
- **chat-A** › "Which language do I prefer?" → 200 "I don't know: you haven't told me in this conversation."
  - model input: `system(...) | user: "Which language do I prefer?"`
- **chat-B** › "Which language do I prefer?" → 200 "I don't know: you haven't told me in this conversation."
  - model input: `system(...) | user: "Which language do I prefer?"`

## Milestone: array

- **chat-A** › "My preferred language is JavaScript." → 200 "Explanation #1: a closure keeps access to variables from where it was created."
  - model input: `system(...) | user: "My preferred language is JavaScript."`
- **chat-B** › "My preferred language is Python." → 200 "Explanation #2: a closure keeps access to variables from where it was created."
  - model input: `system(...) | user: "My preferred language is JavaScript." | assistant: "Explanation #1: a closure keeps access to variables from whe…" | user: "My preferred language is Python."`
- **chat-A** › "Which language do I prefer?" → 200 "Your preferred language is Python."
  - model input: `system(...) | user: "My preferred language is JavaScript." | assistant: "Explanation #1: a closure keeps access to variables from whe…" | user: "My preferred language is Python." | assistant: "Explanation #2: a closure keeps access to variables from whe…" | user: "Which language do I prefer?"`
- **chat-B** › "Which language do I prefer?" → 200 "Your preferred language is Python."
  - model input: `system(...) | user: "My preferred language is JavaScript." | assistant: "Explanation #1: a closure keeps access to variables from whe…" | user: "My preferred language is Python." | assistant: "Explanation #2: a closure keeps access to variables from whe…" | user: "Which language do I prefer?" | assistant: "Your preferred language is Python." | user: "Which language do I prefer?"`

## Milestone: map

- **chat-A** › "My preferred language is JavaScript." → 200 "Explanation #1: a closure keeps access to variables from where it was created."
  - model input: `system(...) | user: "My preferred language is JavaScript."`
- **chat-B** › "My preferred language is Python." → 200 "Explanation #2: a closure keeps access to variables from where it was created."
  - model input: `system(...) | user: "My preferred language is Python."`
- **chat-A** › "Which language do I prefer?" → 200 "Your preferred language is JavaScript."
  - model input: `system(...) | user: "My preferred language is JavaScript." | assistant: "Explanation #1: a closure keeps access to variables from whe…" | user: "Which language do I prefer?"`
- **chat-B** › "Which language do I prefer?" → 200 "Your preferred language is Python."
  - model input: `system(...) | user: "My preferred language is Python." | assistant: "Explanation #2: a closure keeps access to variables from whe…" | user: "Which language do I prefer?"`
- **chat-A** › "Explain the previous example again, simpler." → 200 "Simpler version of: "Your preferred language is JavaScript.""
  - model input: `system(...) | user: "My preferred language is JavaScript." | assistant: "Explanation #1: a closure keeps access to variables from whe…" | user: "Which language do I prefer?" | assistant: "Your preferred language is JavaScript." | user: "Explain the previous example again, simpler."`
- **DELETE chat-A** → 204
- **chat-A** › "Which language do I prefer?" → 200 "I don't know: you haven't told me in this conversation."
  - model input: `system(...) | user: "Which language do I prefer?"`
- **chat-B** › "Which language do I prefer?" → 200 "Your preferred language is Python."
  - model input: `system(...) | user: "My preferred language is Python." | assistant: "Explanation #2: a closure keeps access to variables from whe…" | user: "Which language do I prefer?" | assistant: "Your preferred language is Python." | user: "Which language do I prefer?"`
- **bad id!** › "hello" → 400 "conversationId must be 1-100 letters, digits, hyphens or underscores."
- **chat-B** › "   " → 400 "prompt must be a non-empty string."

