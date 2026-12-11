import api from "./api.js";

// ASSUMPTIONS about your backend (change them here only if your backend differs):
// - POST /papers/:id/chat   body: { message, conversationId? }
//   replies with an answer text, sources [{ page, text }] and a conversation id.
//   When no conversationId is sent, the backend starts a new conversation.
// - GET /papers/:id/conversations      lists conversations for a paper
// - GET /conversations/:id/messages    lists messages (role: user or assistant)
// - DELETE /conversations/:id          deletes a conversation

function normalizeSource(source) {
  return {
    page: source?.page ?? source?.pageNumber ?? null,
    text: source?.text ?? source?.snippet ?? source?.content ?? "",
  };
}

function normalizeSources(list) {
  return Array.isArray(list) ? list.map(normalizeSource) : [];
}

function normalizeMessage(message, index) {
  const role = String(message?.role ?? message?.sender ?? "").toLowerCase();
  return {
    id: message?.id ?? `message-${index}`,
    role: role === "user" ? "user" : "assistant",
    content: message?.content ?? message?.text ?? message?.message ?? "",
    sources: normalizeSources(message?.sources ?? message?.references ?? message?.citations),
    createdAt: message?.createdAt ?? null,
  };
}

function pickList(body, key) {
  const list = body?.[key] ?? body?.data?.[key] ?? body?.data ?? body ?? [];
  return Array.isArray(list) ? list : [];
}

export async function getConversations(paperId) {
  const response = await api.get(`/papers/${paperId}/conversations`);
  return pickList(response.data, "conversations")
    .map((conversation) => ({
      id: conversation.id,
      title: conversation.title ?? null,
      createdAt: conversation.createdAt ?? null,
    }))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)); // newest first
}

export async function getMessages(conversationId) {
  const response = await api.get(`/conversations/${conversationId}/messages`);
  return pickList(response.data, "messages")
    .map(normalizeMessage)
    .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)); // oldest first
}

export async function sendMessage(paperId, { message, conversationId }) {
  const response = await api.post(
    `/papers/${paperId}/chat`,
    { message, conversationId: conversationId ?? undefined },
    { timeout: 120000 } // AI answers can be slow, so allow two minutes
  );
  const body = response.data?.data ?? response.data ?? {};

  const content =
    body.answer ?? body.reply ?? body.response ?? body.message?.content ?? body.message ?? "";

  return {
    content: typeof content === "string" ? content : String(content),
    sources: normalizeSources(body.sources ?? body.references ?? body.citations ?? body.message?.sources),
    conversationId: body.conversationId ?? body.conversation?.id ?? null,
  };
}

export async function deleteConversation(conversationId) {
  await api.delete(`/conversations/${conversationId}`);
}
