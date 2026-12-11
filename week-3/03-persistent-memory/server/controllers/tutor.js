import { HttpError } from "../lib/httpError.js";
import { requireConversationId, requirePrompt } from "../lib/validation.js";
import { askTutor } from "../services/tutor.service.js";

export function createTutorController({ llm, history, trace = false }) {
  // POST /api/tutor/chat { conversationId, prompt } -> { conversationId, response }  (contract unchanged)
  async function chat(req, res) {
    const conversationId = requireConversationId(req.body?.conversationId);
    const prompt = requirePrompt(req.body?.prompt);

    const previous = await history.getHistory(conversationId); // DB error -> 500 (thrown as-is)
    let response;
    try {
      response = await askTutor(llm, previous, prompt, { trace, conversationId, mode: history.mode });
    } catch (err) {
      console.error("Tutor: model call failed:", err?.message ?? err);
      throw new HttpError(502, "The tutor is temporarily unavailable. Please try again.");
    }
    if (!response) throw new HttpError(502, "The tutor returned an empty answer. Please try again.");

    await history.appendTurn(conversationId, prompt, response); // awaited: no success before the write
    res.json({ conversationId, response });
  }

  async function clear(req, res) {
    await history.clear(requireConversationId(req.params.id));
    res.status(204).end();
  }

  // GET /api/conversations -> [{ id, title, updatedAt }], most recent first. No model call.
  async function list(req, res) {
    res.json(await history.listConversations());
  }

  // GET /api/conversations/:id/messages -> { conversationId, messages }. No model call.
  async function messages(req, res) {
    const conversationId = requireConversationId(req.params.id);
    const msgs = await history.getConversationMessages(conversationId);
    if (!msgs) throw new HttpError(404, "Conversation not found.");
    res.json({ conversationId, messages: msgs });
  }

  return { chat, clear, list, messages };
}
