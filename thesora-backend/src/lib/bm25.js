// A small keyword search (BM25) used when a paper is too long to send whole.

const STOPWORDS = new Set(
  ("the and for are but not you all any can had her was one our out has his how its may new now old see two " +
    "who did get let say she too use that with have this will your from they know want been good much some " +
    "time very when come here just like long make many more only over such take than them well were what " +
    "which their there these those about after again also because before being between both could does doing " +
    "during each other should since still then through under until while would paper study").split(/\s+/)
);

function stem(word) {
  return word.length > 4 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

export function tokenize(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.filter((word) => word.length >= 3 && !STOPWORDS.has(word)).map(stem);
}

// Returns [{ chunk, score }] for chunks that match, best first.
export function rankChunks(chunks, query, { k1 = 1.5, b = 0.75 } = {}) {
  const queryTerms = [...new Set(tokenize(query))];
  if (queryTerms.length === 0 || chunks.length === 0) return [];

  const docs = chunks.map((chunk) => {
    const tokens = tokenize(chunk.content);
    const counts = new Map();
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
    return { chunk, counts, length: tokens.length };
  });

  const averageLength = docs.reduce((sum, doc) => sum + doc.length, 0) / docs.length || 1;
  const total = docs.length;

  const documentFrequency = new Map(
    queryTerms.map((term) => [term, docs.filter((doc) => doc.counts.has(term)).length])
  );

  return docs
    .map((doc) => {
      let score = 0;
      for (const term of queryTerms) {
        const count = doc.counts.get(term);
        if (!count) continue;
        const df = documentFrequency.get(term);
        const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
        score += (idf * (count * (k1 + 1))) / (count + k1 * (1 - b + (b * doc.length) / averageLength));
      }
      return { chunk: doc.chunk, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b2) => b2.score - a.score);
}
