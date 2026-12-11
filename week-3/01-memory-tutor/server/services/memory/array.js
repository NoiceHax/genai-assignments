// Milestone 2 (intentionally UNSAFE, kept for the demonstration): one module-level array shared by everyone.
// The conversationId is ignored, so chat B sees chat A's messages. Never use this in a real app.
export function createArrayMemory() {
  const history = []; // single global history

  return {
    mode: "array",
    getHistory: (_conversationId) => history.map((m) => ({ ...m })),
    appendTurn(_conversationId, userText, assistantText) {
      history.push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    clear: (_conversationId) => {
      history.length = 0; // clearing "one" chat wipes every chat
    },
  };
}
