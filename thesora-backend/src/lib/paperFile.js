import { readFile } from "node:fs/promises";
import path from "node:path";

// Returns a stored document's bytes for a paper.
//
// This version assumes the upload was saved on the server's disk and that the
// Paper record has a `filePath` field. If your files live somewhere else, this is
// the ONLY function to change. For example, for a file stored at a URL:
//   const response = await fetch(paper.fileUrl);
//   return Buffer.from(await response.arrayBuffer());
export async function readPaperFile(paper) {
  if (!paper.filePath) {
    throw new Error("This paper has no stored file path.");
  }
  return readFile(path.resolve(paper.filePath));
}
