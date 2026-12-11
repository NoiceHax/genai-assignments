const base = import.meta.env.VITE_API_URL || "/api";
export const CHAT_PATH = import.meta.env.VITE_CHAT_PATH || "/tutor/chat"; // or "/ai/chat" for StudyPilot

async function request(path, options) {
  const res = await fetch(base + path, { headers: { "Content-Type": "application/json" }, ...options });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
  return data;
}

export const sendPrompt = (conversationId, prompt) =>
  request(CHAT_PATH, { method: "POST", body: JSON.stringify({ conversationId, prompt }) });

export const clearServerHistory = (conversationId) =>
  request(`/tutor/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });

export const listConversations = () => request("/conversations");
export const loadConversation = (id) => request(`/conversations/${encodeURIComponent(id)}/messages`);
