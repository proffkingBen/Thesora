// Prepares papers for the AI chat. Run it once for papers uploaded BEFORE the chatbot
// existed, or to retry papers that failed or got stuck:
//   node scripts/reprocess-papers.js
import "dotenv/config";
import prisma from "../src/lib/db.js";
import { PAPER_STATUS } from "../src/config/ai.js";
import { processPaper } from "../src/services/processingService.js";

const papers = await prisma.paper.findMany({
  where: { status: { not: PAPER_STATUS.READY } },
  select: { id: true, title: true },
  orderBy: { id: "asc" },
});

console.log(`Found ${papers.length} paper(s) to process.`);

for (const paper of papers) {
  const result = await processPaper(paper.id);
  console.log(
    result.ok
      ? `OK      #${paper.id} ${paper.title} (${result.pages} pages, ${result.chunks} pieces)`
      : `FAILED  #${paper.id} ${paper.title}: ${result.error}`
  );
}

await prisma.$disconnect();
