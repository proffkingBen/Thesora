import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { assertFileMatchesExtension } from "./fileValidation.js";

test("assertFileMatchesExtension accepts PowerPoint signatures", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "thesora-validation-"));
  const pptPath = path.join(directory, "slides.ppt");
  const pptxPath = path.join(directory, "slides.pptx");
  await writeFile(pptPath, Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  await writeFile(pptxPath, Buffer.from([0x50, 0x4b, 0x03, 0x04]));

  try {
    await assert.doesNotReject(assertFileMatchesExtension(pptPath));
    await assert.doesNotReject(assertFileMatchesExtension(pptxPath));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("assertFileMatchesExtension rejects unsupported file extensions", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "thesora-validation-"));
  const filePath = path.join(directory, "slides.key");
  await writeFile(filePath, "unsupported");

  try {
    await assert.rejects(assertFileMatchesExtension(filePath), { status: 400 });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
