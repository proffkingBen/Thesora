import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";
import { extractPages } from "./pdfText.js";

const SECTION_SIZE = 3000;

export async function extractPagesFromFile(filePath, { maxPages = 400 } = {}) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === ".pdf") {
    const buffer = await fs.readFile(filePath);
    return extractPages(buffer, { maxPages });
  }

  return splitIntoSections(await extractTextFromFile(filePath));
}

export async function extractTextFromFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === ".docx") {
    const { value } = await mammoth.extractRawText({ path: filePath });
    return value;
  }

  if (ext === ".txt" || ext === ".md") {
    return fs.readFile(filePath, "utf8");
  }

  throw new Error(`Unsupported file type: ${ext}`);
}

export function splitIntoSections(text, size = SECTION_SIZE) {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\u0000/g, "");
  const paragraphs = normalized
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .flatMap((paragraph) => {
      if (paragraph.length <= size) return [paragraph];
      const pieces = [];
      for (let index = 0; index < paragraph.length; index += size) {
        pieces.push(paragraph.slice(index, index + size));
      }
      return pieces;
    });

  const sections = [];
  let current = "";
  for (const paragraph of paragraphs) {
    if (current && current.length + paragraph.length + 2 > size) {
      sections.push(current);
      current = "";
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }
  if (current) sections.push(current);

  return sections.map((sectionText, index) => ({ page: index + 1, text: sectionText }));
}
