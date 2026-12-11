import fs from "node:fs/promises";
import path from "node:path";
import { HttpError } from "./httpError.js";

export const ALLOWED_UPLOAD_EXTENSIONS = [".pdf", ".docx", ".ppt", ".pptx", ".txt", ".md"];

export async function assertFileMatchesExtension(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext)) {
    throw new HttpError(400, "Unsupported file type. Upload a PDF, DOCX, PPT, PPTX, TXT or MD file.");
  }

  if (ext === ".pdf") {
    const head = await readHead(filePath, 5);
    if (head.toString("latin1") !== "%PDF-") {
      throw new HttpError(400, "This file is not a valid PDF.");
    }
    return;
  }

  if (ext === ".docx" || ext === ".pptx") {
    const head = await readHead(filePath, 4);
    if (head[0] !== 0x50 || head[1] !== 0x4b || head[2] !== 0x03 || head[3] !== 0x04) {
      const type = ext === ".docx" ? "Word (DOCX)" : "PowerPoint (PPTX)";
      throw new HttpError(400, `This file is not a valid ${type} document.`);
    }
    return;
  }

  if (ext === ".ppt") {
    const head = await readHead(filePath, 8);
    const signature = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    if (!head.equals(signature)) {
      throw new HttpError(400, "This file is not a valid PowerPoint (PPT) document.");
    }
    return;
  }

  const buffer = await fs.readFile(filePath);
  if (buffer.includes(0)) {
    throw new HttpError(400, "This text file contains binary data.");
  }
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    throw new HttpError(400, "This text file must be saved as UTF-8.");
  }
}

async function readHead(filePath, length) {
  const handle = await fs.open(filePath, "r");
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}
