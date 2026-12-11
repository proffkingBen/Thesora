import api from "./api.js";

function readList(body, key) {
  if (!Array.isArray(body?.[key])) {
    throw new Error(`The server returned an invalid ${key} response.`);
  }
  return body[key];
}

function normalizeMessage(message) {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    sources: Array.isArray(message.sources) ? message.sources : [],
    createdAt: message.createdAt,
  };
}

export async function getConversations(paperId) {
  const response = await api.get(`/papers/${paperId}/conversations`);
  return readList(response.data, "conversations")
    .map((conversation) => ({
      id: conversation.id,
      title: conversation.title ?? null,
      createdAt: conversation.createdAt ?? null,
    }))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export async function getMessages(conversationId) {
  const response = await api.get(`/conversations/${conversationId}/messages`);
  return readList(response.data, "messages")
    .map(normalizeMessage)
    .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
}

export async function sendMessage(paperId, { message, conversationId }) {
  const response = await api.post(
    `/papers/${paperId}/chat`,
    { message, conversationId: conversationId ?? undefined },
    { timeout: 120000 }
  );
  const body = response.data;
  if (
    typeof body?.answer !== "string" ||
    !Array.isArray(body.sources) ||
    typeof body.conversationId !== "string"
  ) {
    throw new Error("The server returned an invalid chat response.");
  }

  return {
    content: body.answer,
    sources: body.sources,
    conversationId: body.conversationId,
  };
}

export async function deleteConversation(conversationId) {
  await api.delete(`/conversations/${conversationId}`);
}
