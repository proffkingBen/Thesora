import prisma from "../lib/prisma.js";
import { aiConfig, PAPER_STATUS } from "../config/ai.js";
import { extractPagesFromFile } from "../lib/fileExtraction.js";
import { chunkPages } from "../lib/chunker.js";

const MIN_TEXT_CHARS = 20; // ignore nearly empty files across PDFs and text formats

// Reads a paper's supported file, stores its text in searchable pieces, and updates its status.
// Call it WITHOUT await after an upload so the upload request answers right away:
//   processPaper(paper.id).catch(console.error);
// It never throws: on failure it marks the paper FAILED and returns { ok: false, error }.
export async function processPaper(paperId) {
  await prisma.paper.update({ where: { id: paperId }, data: { status: PAPER_STATUS.PROCESSING } });

  try {
    const paper = await prisma.paper.findUnique({ where: { id: paperId } });
    if (!paper) throw new Error("Paper not found.");

    const pages = await extractPagesFromFile(paper.previewPath ?? paper.filePath, { maxPages: aiConfig.maxPages });
    const chunks = chunkPages(pages);

    const totalChars = chunks.reduce((sum, chunk) => sum + chunk.charCount, 0);
    if (totalChars < MIN_TEXT_CHARS) {
      throw new Error("No readable text was found. The file may be empty or a scanned PDF.");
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
      .catch((statusError) => {
        console.error(`[processing] paper ${paperId} status could not be marked FAILED: ${statusError.message}`);
      });
    return { ok: false, error: error.message };
  }
}
