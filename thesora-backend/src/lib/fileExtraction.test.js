import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { extractPagesFromFile, extractTextFromFile, splitIntoSections } from "./fileExtraction.js";

test("splitIntoSections creates numbered text sections", () => {
  const pages = splitIntoSections("First paragraph.\n\nSecond paragraph.");
  assert.deepEqual(pages, [
    { page: 1, text: "First paragraph.\n\nSecond paragraph." },
  ]);
});

test("extractPagesFromFile reads TXT files", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "thesora-"));
  const filePath = path.join(directory, "notes.txt");
  await writeFile(filePath, "A readable text document.", "utf8");
  try {
    assert.equal(await extractTextFromFile(filePath), "A readable text document.");
    assert.deepEqual(await extractPagesFromFile(filePath), [
      { page: 1, text: "A readable text document." },
    ]);
  } finally {
    await rm(directory, { recursive: true });
  }
});
