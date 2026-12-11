// Splits each page's text into pieces of roughly `maxChars` characters.
// A piece never crosses a page, so every piece has an exact page number.

function findCut(text, maxChars) {
  const window = text.slice(0, maxChars);
  const minCut = Math.floor(maxChars * 0.5);
  const sentenceEnd = Math.max(window.lastIndexOf(". "), window.lastIndexOf("? "), window.lastIndexOf("! "));
  if (sentenceEnd >= minCut) return sentenceEnd + 1; // cut after the full stop
  const space = window.lastIndexOf(" ");
  return space >= minCut ? space : maxChars;
}

function splitText(text, maxChars) {
  const pieces = [];
  let rest = text.trim();
  while (rest.length > maxChars) {
    const cut = findCut(rest, maxChars);
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces;
}

export function chunkPages(pages, { maxChars = 1200 } = {}) {
  const chunks = [];
  let index = 0;
  for (const { page, text } of pages) {
    for (const content of splitText(text, maxChars)) {
      chunks.push({ page, index, content, charCount: content.length });
      index += 1;
    }
  }
  return chunks;
}
