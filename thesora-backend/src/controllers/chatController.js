import { z } from "zod";
import { HttpError } from "../lib/httpError.js";
import { parseId } from "../lib/ids.js";
import * as conversations from "../services/conversationService.js";

const chatBody = z.object({
  message: z
    .string({ error: "Type a question first" })
    .trim()
    .min(1, "Type a question first")
    .max(2000, "Keep your question under 2000 characters"),
  conversationId: z.union([z.number(), z.string()]).nullish(),
});

const createBody = z.object({
  paperId: z.union([z.number(), z.string()]),
  title: z.string().trim().max(120).optional(),
});

function sendError(res, error) {
  if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
  if (error instanceof z.ZodError) {
    return res.status(400).json({ message: error.issues[0]?.message ?? "Invalid request" });
  }
  console.error(error);
  return res.status(500).json({ message: "Something went wrong on the server." });
}

// Wraps a handler so every error becomes a clean JSON response.
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    sendError(res, error);
  }
};

export const chatWithPaper = handle(async (req, res) => {
  const paperId = parseId(req.params.id, "paper id");
  const body = chatBody.parse(req.body ?? {});
  const conversationId = body.conversationId ? parseId(body.conversationId, "conversation id") : null;

  const result = await conversations.chat(req.user.id, paperId, { message: body.message, conversationId });
  res.json(result);
});

export const listPaperConversations = handle(async (req, res) => {
  const paperId = parseId(req.params.id, "paper id");
  res.json({ conversations: await conversations.listConversations(req.user.id, paperId) });
});

export const createConversation = handle(async (req, res) => {
  const body = createBody.parse(req.body ?? {});
  const conversation = await conversations.createConversation(req.user.id, {
    paperId: parseId(body.paperId, "paper id"),
    title: body.title,
  });
  res.status(201).json({ conversation });
});

export const getConversation = handle(async (req, res) => {
  const conversation = await conversations.getConversation(req.user.id, parseId(req.params.id, "conversation id"));
  res.json({ conversation });
});

export const getConversationMessages = handle(async (req, res) => {
  const messages = await conversations.listMessages(req.user.id, parseId(req.params.id, "conversation id"));
  res.json({ messages });
});

export const deleteConversation = handle(async (req, res) => {
  await conversations.deleteConversation(req.user.id, parseId(req.params.id, "conversation id"));
  res.status(204).end();
});
