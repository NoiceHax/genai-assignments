// Milestone 3: a Map keyed by conversation ID. Each conversation has its own ordered history.
// Lives in server RAM only: a restart loses everything, and nothing bounds its growth.
export function createMapMemory() {
  const conversations = new Map(); // conversationId -> [{ role, content }, ...]

  return {
    mode: "map",
    // Unseen IDs simply have no history yet; nothing is created on read.
    getHistory(conversationId) {
      return (conversations.get(conversationId) ?? []).map((m) => ({ ...m })); // copies: callers cannot mutate storage
    },
    // Called only after a successful, non-empty answer, so a failed turn leaves no half-written history.
    appendTurn(conversationId, userText, assistantText) {
      if (!conversations.has(conversationId)) conversations.set(conversationId, []);
      conversations.get(conversationId).push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    clear(conversationId) {
      conversations.delete(conversationId);
    },
    size: () => conversations.size,
  };
}
