// The AI cites pages in its answer like [p. 4], (p. 4) or [pp. 4-6].
// These helpers turn those markers into the "sources" list the frontend shows.

const MARKER = /[\[(]\s*(?:pp?\.|pages?)\s*([^\])]+)[\])]/gi;

export function extractCitedPages(answer, allowedPages) {
  const found = new Set();

  for (const match of answer.matchAll(MARKER)) {
    for (const rawPart of match[1].split(/[,;&]|\band\b/i)) {
      const part = rawPart.trim().replace(/^(?:pp?\.|pages?)\s*/i, "");
      const range = part.match(/^(\d+)\s*[-\u2013\u2014]\s*(\d+)$/);
      if (range) {
        const start = Number(range[1]);
        const end = Number(range[2]);
        if (end >= start && end - start <= 20) {
          for (let page = start; page <= end; page += 1) found.add(page);
        }
      } else if (/^\d+$/.test(part)) {
        found.add(Number(part));
      }
    }
  }

  // Ignore page numbers the AI was never shown (it may have made them up)
  return [...found].filter((page) => allowedPages.has(page)).sort((a, b) => a - b);
}

function words(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []);
}

// Picks the sentence on the page that best matches what the answer said.
export function bestSnippet(pageText, answer, maxLength = 240) {
  const answerWords = new Set(words(answer));
  const sentences = pageText.split(/(?<=[.!?])\s+/).filter(Boolean);

  let best = "";
  let bestScore = 0;
  for (const sentence of sentences) {
    const score = words(sentence).filter((word) => answerWords.has(word)).length;
    if (score > bestScore) {
      best = sentence;
      bestScore = score;
    }
  }

  const snippet = bestScore > 0 ? best : pageText;
  return snippet.length > maxLength ? `${snippet.slice(0, maxLength - 1).trim()}\u2026` : snippet;
}

export function buildSources(answer, pages) {
  const byPage = new Map(pages.map((entry) => [entry.page, entry.text]));
  return extractCitedPages(answer, new Set(byPage.keys())).map((page) => ({
    page,
    text: bestSnippet(byPage.get(page), answer),
  }));
}
