import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { convertOfficeDocumentToPdf } from "./officeConverter.js";

test("convertOfficeDocumentToPdf reports when LibreOffice is unavailable", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "thesora-conversion-"));
  const previousExecutable = process.env.SOFFICE_PATH;
  process.env.SOFFICE_PATH = path.join(directory, "missing-soffice");

  try {
    await assert.rejects(
      convertOfficeDocumentToPdf(
        path.join(directory, "input.docx"),
        path.join(directory, "output.pdf"),
      ),
      { status: 503 },
    );
  } finally {
    if (previousExecutable === undefined) delete process.env.SOFFICE_PATH;
    else process.env.SOFFICE_PATH = previousExecutable;
    await rm(directory, { recursive: true, force: true });
  }
});
