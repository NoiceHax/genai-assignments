import { HttpError } from "../lib/httpError.js";
import { requireConversationId, requirePrompt } from "../lib/validation.js";
import { askTutor } from "../services/tutor.service.js";

export function createTutorController({ llm, memory, trace = false }) {
  // POST /api/tutor/chat { conversationId, prompt } -> { conversationId, response }
  async function chat(req, res) {
    const conversationId = requireConversationId(req.body?.conversationId);
    const prompt = requirePrompt(req.body?.prompt);

    // History is read BEFORE the call and the current prompt is NOT stored yet,
    // so it appears exactly once in the model input.
    const history = memory.getHistory(conversationId);
    let response;
    try {
      response = await askTutor(llm, history, prompt, { trace, conversationId, mode: memory.mode });
    } catch (err) {
      console.error("Tutor: model call failed:", err?.message ?? err);
      throw new HttpError(502, "The tutor is temporarily unavailable. Please try again.");
    }
    if (!response) throw new HttpError(502, "The tutor returned an empty answer. Please try again.");

    memory.appendTurn(conversationId, prompt, response); // only successful turns are remembered
    res.json({ conversationId, response });
  }

  // DELETE /api/tutor/conversations/:id -> 204. Reusing the ID afterwards starts with empty history.
  function clear(req, res) {
    memory.clear(requireConversationId(req.params.id));
    res.status(204).end();
  }

  return { chat, clear };
}
