import prisma from "../lib/db.js";
import { aiConfig, PAPER_STATUS } from "../config/ai.js";
import { HttpError } from "../lib/httpError.js";
import { getPaperContext } from "./retrievalService.js";
import { askAboutPaper } from "./aiService.js";
import { buildSources } from "../lib/citations.js";

// ---- Ownership checks: a user may only touch their own papers and chats ----

async function getOwnedPaper(userId, paperId) {
  const paper = await prisma.paper.findFirst({ where: { id: paperId, userId } });
  if (!paper) throw new HttpError(404, "Paper not found.");
  return paper;
}

async function getOwnedConversation(userId, conversationId) {
  const conversation = await prisma.conversation.findFirst({ where: { id: conversationId, userId } });
  if (!conversation) throw new HttpError(404, "Conversation not found.");
  return conversation;
}

// ---- Shapes sent to the frontend ----

const presentConversation = (c) => ({
  id: c.id,
  paperId: c.paperId,
  title: c.title,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

const presentMessage = (m) => ({
  id: m.id,
  role: m.role,
  content: m.content,
  sources: Array.isArray(m.sources) ? m.sources : [],
  createdAt: m.createdAt,
});

function makeTitle(message) {
  const oneLine = message.replace(/\s+/g, " ").trim();
  return oneLine.length > 60 ? `${oneLine.slice(0, 59).trim()}\u2026` : oneLine;
}

// ---- Conversations ----

export async function listConversations(userId, paperId) {
  await getOwnedPaper(userId, paperId);
  const conversations = await prisma.conversation.findMany({
    where: { paperId, userId },
    orderBy: { createdAt: "desc" },
  });
  return conversations.map(presentConversation);
}

export async function createConversation(userId, { paperId, title }) {
  await getOwnedPaper(userId, paperId);
  const conversation = await prisma.conversation.create({
    data: { paperId, userId, title: title ?? null },
  });
  return presentConversation(conversation);
}

export async function getConversation(userId, conversationId) {
  return presentConversation(await getOwnedConversation(userId, conversationId));
}

export async function listMessages(userId, conversationId) {
  await getOwnedConversation(userId, conversationId);
  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return messages.map(presentMessage);
}

export async function deleteConversation(userId, conversationId) {
  await getOwnedConversation(userId, conversationId);
  await prisma.conversation.delete({ where: { id: conversationId } }); // its messages go with it
}

// ---- Asking a question ----

export async function chat(userId, paperId, { message, conversationId }) {
  const paper = await getOwnedPaper(userId, paperId);

  if (paper.status !== PAPER_STATUS.READY) {
    throw new HttpError(409, "This paper is still being processed. Try again in a moment.");
  }

  // Continue an existing conversation, or start a new one
  let conversation = null;
  let history = [];
  let previousQuestion = null;

  if (conversationId) {
    conversation = await getOwnedConversation(userId, conversationId);
    if (conversation.paperId !== paperId) {
      throw new HttpError(400, "That conversation belongs to a different paper.");
    }
    const recent = await prisma.message.findMany({
      where: { conversationId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: aiConfig.historyMessages,
    });
    history = recent.reverse().map((m) => ({ role: m.role, content: m.content }));
    previousQuestion = [...history].reverse().find((m) => m.role === "user")?.content ?? null;
  }

  const context = await getPaperContext({ paperId, question: message, previousQuestion });
  const { text: answer } = await askAboutPaper({ title: paper.title, context, history, question: message });
  const sources = buildSources(answer, context.pages);

  // Save the question and answer together, only after the AI has answered.
  // (If the AI fails, nothing is saved, so retrying never creates duplicates.)
  const saved = await prisma.$transaction(async (tx) => {
    const target =
      conversation ??
      (await tx.conversation.create({ data: { paperId, userId, title: makeTitle(message) } }));

    const now = Date.now(); // explicit times keep the question before its answer
    await tx.message.create({
      data: { conversationId: target.id, role: "user", content: message, createdAt: new Date(now) },
    });
    const reply = await tx.message.create({
      data: { conversationId: target.id, role: "assistant", content: answer, sources, createdAt: new Date(now + 1) },
    });
    await tx.conversation.update({ where: { id: target.id }, data: { updatedAt: new Date() } });
    return { conversation: target, reply };
  });

  return {
    answer,
    sources,
    conversationId: saved.conversation.id,
    conversation: presentConversation(saved.conversation),
    message: presentMessage(saved.reply),
    contextMode: context.mode,
  };
}
