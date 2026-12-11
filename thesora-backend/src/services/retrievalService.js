import prisma from "../lib/prisma.js";
import { aiConfig } from "../config/ai.js";
import { HttpError } from "../lib/httpError.js";
import { rankChunks } from "../lib/bm25.js";

const BROAD_QUESTION =
  /\b(summar\w*|overview|main (idea|point)s?|abstract|conclusions?|key findings?|objectives?|purpose|contributions?|limitations?|methodolog\w*|methods?)\b/i;

function groupByPage(chunks) {
  const pages = new Map();
  for (const chunk of chunks) {
    pages.set(chunk.page, [...(pages.get(chunk.page) ?? []), chunk.content]);
  }
  return [...pages.entries()]
    .sort(([a], [b]) => a - b)
    .map(([page, texts]) => ({ page, text: texts.join(" ") }));
}

// Picks `count` chunks spread evenly across the paper
function evenSample(chunks, count) {
  if (chunks.length <= count) return chunks;
  const step = chunks.length / count;
  return Array.from({ length: count }, (_, i) => chunks[Math.floor(i * step)]);
}

// Decides which part of the paper the AI gets to see for this question.
//  - short paper: the whole text
//  - long paper:  the opening, the best keyword matches, and (for broad questions) a spread of sections
export async function getPaperContext({ paperId, question, previousQuestion }) {
  const { _sum } = await prisma.paperChunk.aggregate({
    where: { paperId },
    _sum: { charCount: true },
  });
  const totalChars = _sum.charCount ?? 0;

  if (totalChars === 0) {
    throw new HttpError(409, "This paper has not been processed yet, so the AI cannot read it.");
  }

  const chunks = await prisma.paperChunk.findMany({
    where: { paperId },
    orderBy: { index: "asc" },
    select: { page: true, index: true, content: true },
  });

  if (totalChars <= aiConfig.fullPaperCharLimit) {
    return { mode: "full", pages: groupByPage(chunks) };
  }

  // Long paper: choose excerpts, within a size budget
  const ranked = rankChunks(chunks, [previousQuestion, question].filter(Boolean).join(" "));
  const selected = new Map();
  let budget = aiConfig.excerptCharBudget;

  const take = (chunk) => {
    if (!chunk || selected.has(chunk.index) || chunk.content.length > budget) return;
    selected.set(chunk.index, chunk);
    budget -= chunk.content.length;
  };

  chunks.slice(0, 2).forEach(take); // title and abstract
  ranked.slice(0, 12).forEach((result) => take(result.chunk)); // best keyword matches
  if (ranked.length < 3 || BROAD_QUESTION.test(question)) {
    evenSample(chunks, 12).forEach(take);
    chunks.slice(-2).forEach(take); // usually the conclusion
  }

  const ordered = [...selected.values()].sort((a, b) => a.index - b.index);
  return { mode: "excerpts", pages: groupByPage(ordered) };
}
