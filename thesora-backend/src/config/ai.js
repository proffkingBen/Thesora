// Settings for the AI chatbot. Values come from environment variables (.env).
// They are read lazily (when first used), so it does not matter whether
// dotenv has loaded before or after this file is imported.

const toInt = (value, fallback) => {
  const number = Number.parseInt(value ?? "", 10);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
};

export const aiConfig = {
  get apiKey() {
    return process.env.GEMINI_API_KEY;
  },
  get model() {
    return process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  },
  get maxOutputTokens() {
    return toInt(process.env.AI_MAX_OUTPUT_TOKENS, 1200);
  },
  // Papers with less text than this are sent to the AI whole (about 40,000 tokens).
  get fullPaperCharLimit() {
    return toInt(process.env.AI_FULL_PAPER_CHAR_LIMIT, 150000);
  },
  // For longer papers we send only the most relevant excerpts, up to this much text.
  get excerptCharBudget() {
    return toInt(process.env.AI_EXCERPT_CHAR_BUDGET, 60000);
  },
  get maxPages() {
    return toInt(process.env.AI_MAX_PDF_PAGES, 400);
  },
  get maxRetries() {
    return toInt(process.env.AI_MAX_RETRIES, 2);
  },
  historyMessages: 10, // how many earlier messages are sent for follow-up questions
};

// These must match the status values your frontend and Paper model use.
export const PAPER_STATUS = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  READY: "READY",
  FAILED: "FAILED",
};
