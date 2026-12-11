import Anthropic from "@anthropic-ai/sdk";
import { aiConfig } from "../config/ai.js";
import { HttpError } from "../lib/httpError.js";
import { SYSTEM_PROMPT, renderPaper } from "../lib/prompt.js";

let client = null;

function getClient() {
  if (!aiConfig.apiKey) {
    throw new HttpError(503, "The AI assistant is not set up on the server yet.");
  }
  client ??= new Anthropic({
    apiKey: aiConfig.apiKey,
    timeout: 90_000,
    maxRetries: aiConfig.maxRetries,
  });
  return client;
}

// Turns errors from the AI service into messages that are safe to show users.
function translateError(error) {
  console.error("[ai] request failed:", error?.status ?? "", error?.message ?? error);
  const status = error?.status;

  if (status === 429) return new HttpError(429, "The AI assistant is busy right now. Please try again in a moment.");
  if (status === 529 || status >= 500) return new HttpError(503, "The AI service is having trouble. Please try again shortly.");
  if (status === 401 || status === 403) return new HttpError(502, "The server could not sign in to the AI service. Please tell the site administrator.");
  if (error?.name?.includes("Timeout") || error?.name?.includes("Connection")) {
    return new HttpError(503, "The AI service took too long to answer. Please try again.");
  }
  return new HttpError(502, "The AI assistant could not answer that. Try rephrasing your question.");
}

// history: [{ role: "user" | "assistant", content }] in order, oldest first
export async function askAboutPaper({ title, context, history, question }) {
  const anthropic = getClient();

  const paperBlock = { type: "text", text: renderPaper({ title, pages: context.pages, mode: context.mode }) };
  // When the whole paper is sent, the text is the same for every question, so let
  // the AI service cache it. Repeat questions then cost less and answer faster.
  if (context.mode === "full") paperBlock.cache_control = { type: "ephemeral" };

  const earlier = history.map(({ role, content }) => ({ role, content }));
  while (earlier.length > 0 && earlier[0].role !== "user") earlier.shift(); // must start with the user

  let response;
  try {
    response = await anthropic.messages.create({
      model: aiConfig.model,
      max_tokens: aiConfig.maxOutputTokens,
      system: [{ type: "text", text: SYSTEM_PROMPT }, paperBlock],
      messages: [...earlier, { role: "user", content: question }],
    });
  } catch (error) {
    throw translateError(error);
  }

  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();

  if (!text) throw new HttpError(502, "The AI assistant returned an empty answer. Please try again.");
  return { text, usage: response.usage };
}
