import prisma from "../lib/db.js";
import { aiConfig, PAPER_STATUS } from "../config/ai.js";
import { readPaperFile } from "../lib/paperFile.js";
import { extractPages } from "../lib/pdfText.js";
import { chunkPages } from "../lib/chunker.js";

const MIN_TEXT_CHARS = 200; // less than this means the PDF is probably scanned images

// Reads a paper's PDF, stores its text in searchable pieces, and updates its status.
// Call it WITHOUT await after an upload so the upload request answers right away:
//   processPaper(paper.id).catch(console.error);
// It never throws: on failure it marks the paper FAILED and returns { ok: false, error }.
export async function processPaper(paperId) {
  await prisma.paper.update({ where: { id: paperId }, data: { status: PAPER_STATUS.PROCESSING } });

  try {
    const paper = await prisma.paper.findUnique({ where: { id: paperId } });
    if (!paper) throw new Error("Paper not found.");

    const buffer = await readPaperFile(paper);
    const pages = await extractPages(buffer, { maxPages: aiConfig.maxPages });
    const chunks = chunkPages(pages);

    const totalChars = chunks.reduce((sum, chunk) => sum + chunk.charCount, 0);
    if (totalChars < MIN_TEXT_CHARS) {
      throw new Error("No readable text was found. The PDF may be a scan made of images.");
    }

    // Replace old chunks and flip the status in one all-or-nothing step
    await prisma.$transaction([
      prisma.paperChunk.deleteMany({ where: { paperId } }),
      prisma.paperChunk.createMany({ data: chunks.map((chunk) => ({ ...chunk, paperId })) }),
      prisma.paper.update({ where: { id: paperId }, data: { status: PAPER_STATUS.READY } }),
    ]);

    return { ok: true, pages: pages.length, chunks: chunks.length, characters: totalChars };
  } catch (error) {
    console.error(`[processing] paper ${paperId} failed: ${error.message}`);
    await prisma.paper
      .update({ where: { id: paperId }, data: { status: PAPER_STATUS.FAILED } })
      .catch(() => {});
    return { ok: false, error: error.message };
  }
}
