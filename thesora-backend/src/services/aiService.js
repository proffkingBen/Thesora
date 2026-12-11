import { aiConfig } from "../config/ai.js";
import { HttpError } from "../lib/httpError.js";
import { SYSTEM_PROMPT, renderPaper } from "../lib/prompt.js";

function getApiKey() {
  if (!aiConfig.apiKey) {
    throw new HttpError(503, "The AI assistant is not set up on the server yet.");
  }
  return aiConfig.apiKey;
}

function translateError(error) {
  console.error("[gemini] request failed:", error?.status ?? "", error?.message ?? error);
  if (error?.status === 429) return new HttpError(429, "The AI assistant is busy right now. Please try again in a moment.");
  if (error?.status === 401 || error?.status === 403) return new HttpError(502, "The server could not sign in to the AI service. Please tell the site administrator.");
  if (error?.status === 404) return new HttpError(502, "The configured Gemini model is unavailable. Please check GEMINI_MODEL.");
  if (error?.status >= 500) return new HttpError(503, "The AI service is having trouble. Please try again shortly.");
  if (error?.name === "AbortError") return new HttpError(503, "The AI service took too long to answer. Please try again.");
  return new HttpError(502, "The AI assistant could not answer that. Try rephrasing your question.");
}

// history: [{ role: "user" | "assistant", content }] in order, oldest first
export async function askAboutPaper({ title, context, history, question }) {
  const apiKey = getApiKey();
  const paperText = renderPaper({ title, pages: context.pages, mode: context.mode });
  const contents = history.map(({ role, content }) => ({
    role: role === "assistant" ? "model" : "user",
    parts: [{ text: content }],
  }));
  while (contents.length > 0 && contents[0].role !== "user") contents.shift();
  contents.push({ role: "user", parts: [{ text: question }] });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  let response;
  let body;
  try {
    const model = encodeURIComponent(aiConfig.model);
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: `${SYSTEM_PROMPT}\n\n${paperText}` }],
          },
          contents,
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: aiConfig.maxOutputTokens,
          },
        }),
      },
    );
    body = await response.json();
  } catch (error) {
    throw translateError(error);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw translateError({
      status: response.status,
      message: body?.error?.message,
    });
  }

  const text = body?.candidates?.[0]?.content?.parts
    ?.filter((block) => typeof block.text === "string")
    .map((block) => block.text)
    .join("\n")
    .trim();

  if (!text) throw new HttpError(502, "The AI assistant returned an empty answer. Please try again.");
  return { text, usage: body?.usageMetadata ?? null };
}
