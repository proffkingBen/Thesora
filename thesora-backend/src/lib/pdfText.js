import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

function cleanText(text) {
  return text
    .replace(/\u0000/g, "") // PostgreSQL refuses the null character
    .replace(/-\n(?=\p{Ll})/gu, "") // join words split across lines: "meth-\nodology"
    .replace(/\s*\n\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Reads a PDF and returns its text page by page: [{ page: 1, text: "..." }, ...]
export async function extractPages(buffer, { maxPages = 400 } = {}) {
  const loadingTask = getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    isEvalSupported: false,
    verbosity: 0,
  });
  const pdf = await loadingTask.promise;

  try {
    if (pdf.numPages > maxPages) {
      throw new Error(`This PDF has ${pdf.numPages} pages. The limit is ${maxPages}.`);
    }

    const pages = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      const raw = content.items.map((item) => item.str + (item.hasEOL ? "\n" : "")).join("");
      pages.push({ page: number, text: cleanText(raw) });
      page.cleanup();
    }
    return pages;
  } finally {
    await loadingTask.destroy(); // frees the memory used by the PDF
  }
}
