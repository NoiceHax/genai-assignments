import { ChatGoogle } from "@langchain/google";

// One reusable LangChain Gemini model per process. The model id comes from the environment.
export function createLlm({ apiKey = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL } = {}) {
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set (check server/.env).");
  if (!model) throw new Error("GEMINI_MODEL is not set (check server/.env).");
  return new ChatGoogle({ model, apiKey, temperature: 0.2, maxOutputTokens: 3000 });
}

// Gemini content can be a string or a list of blocks. Return only the trimmed text, never metadata.
export function textOf(result) {
  if (typeof result?.text === "string") return result.text.trim();
  const c = result?.content;
  if (typeof c === "string") return c.trim();
  if (Array.isArray(c)) return c.map((p) => (typeof p === "string" ? p : p?.type === "text" ? p.text ?? "" : "")).join("").trim();
  return "";
}

export async function invokeText(llm, messages) {
  return textOf(await llm.invoke(messages));
}
