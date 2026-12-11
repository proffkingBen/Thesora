import { randomUUID } from "node:crypto";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import prisma from "../lib/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { parseId } from "../lib/ids.js";
import { PAPER_STATUS } from "../config/ai.js";
import { processPaper } from "../services/processingService.js";
import { assertFileMatchesExtension } from "../lib/fileValidation.js";
import { extractTextFromFile } from "../lib/fileExtraction.js";
import { convertOfficeDocumentToPdf } from "../lib/officeConverter.js";

const uploadsDirectory = path.resolve(process.cwd(), "uploads");

const presentPaper = (paper, viewerId) => ({
  id: paper.id,
  unit: paper.unit,
  title: paper.title,
  author: paper.author,
  abstract: paper.abstract,
  publicationYear: paper.publicationYear,
  tags: paper.tags,
  status: paper.status,
  fileName: paper.fileName,
  hasPdfPreview: Boolean(paper.previewPath) || path.extname(paper.fileName).toLowerCase() === ".pdf",
  isOwner: paper.userId === viewerId,
  createdAt: paper.createdAt,
});

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? "Invalid request.");
  }
  return result.data;
}

function parseTags(value) {
  if (value === undefined || value === "") return [];
  if (typeof value !== "string") throw new HttpError(400, "Tags must be text.");

  const text = value.trim();
  let tags;
  if (text.startsWith("[")) {
    try {
      tags = JSON.parse(text);
    } catch {
      throw new HttpError(400, "Tags must be a comma-separated list or JSON array.");
    }
    if (!Array.isArray(tags)) throw new HttpError(400, "Tags must be a JSON array.");
  } else {
    tags = text.split(",");
  }

  return parse(
    z.array(z.string().trim().min(1).max(50)).max(30),
    tags.map((tag) => (typeof tag === "string" ? tag.trim() : tag)),
  );
}

const metadataSchema = z.object({
  unit: z.string().trim().min(1, "A unit code or name is required.").max(120),
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().max(200).optional().transform((value) => value || null),
  abstract: z.string().trim().max(10000).optional().transform((value) => value || null),
  publicationYear: z.preprocess(
    (value) => value === undefined || value === "" || value === null ? undefined : Number(value),
    z.number().int().min(1000).max(new Date().getFullYear() + 1).optional(),
  ),
});

const patchSchema = z.object({
  unit: z.string().trim().min(1, "A unit code or name is required.").max(120).optional(),
  title: z.string().trim().min(1).max(300).optional(),
  author: z.string().trim().max(200).nullable().optional(),
  abstract: z.string().trim().max(10000).nullable().optional(),
  publicationYear: z.preprocess(
    (value) => value === "" || value === null ? null : value,
    z.number().int().min(1000).max(new Date().getFullYear() + 1).nullable(),
  ).optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one paper field to update.");

async function getOwnedPaper(userId, value) {
  const id = parseId(value, "paper id");
  const paper = await prisma.paper.findFirst({ where: { id, userId } });
  if (!paper) throw new HttpError(404, "Paper not found.");
  return paper;
}

async function getAccessiblePaper(value) {
  const id = parseId(value, "paper id");
  const paper = await prisma.paper.findUnique({ where: { id } });
  if (!paper) throw new HttpError(404, "Paper not found.");
  return paper;
}

export async function listPapers(req, res) {
  const query = parse(z.object({
    search: z.string().trim().max(200).optional(),
    status: z.nativeEnum(PAPER_STATUS).optional(),
    sortBy: z.enum(["createdAt", "title", "author", "publicationYear"]).default("createdAt"),
    order: z.enum(["asc", "desc"]).default("desc"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }), req.query);

  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { unit: { contains: query.search, mode: "insensitive" } },
            { title: { contains: query.search, mode: "insensitive" } },
            { author: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [total, papers] = await Promise.all([
    prisma.paper.count({ where }),
    prisma.paper.findMany({
      where,
      orderBy: { [query.sortBy]: query.order },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  res.json({
    papers: papers.map((paper) => presentPaper(paper, req.user.id)),
    pagination: {
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      page: query.page,
      limit: query.limit,
    },
  });
}

export async function uploadPaper(req, res) {
  if (!req.file) throw new HttpError(400, "A PDF, DOCX, PPT, PPTX, TXT or MD file is required.");

  let previewPath;
  let paperCreated = false;
  try {
    await assertFileMatchesExtension(req.file.path);
    const metadata = parse(metadataSchema, req.body ?? {});
    const tags = parseTags(req.body?.tags);
    await mkdir(uploadsDirectory, { recursive: true });

    if (path.extname(req.file.originalname).toLowerCase() !== ".pdf") {
      previewPath = path.join(uploadsDirectory, `${randomUUID()}-preview.pdf`);
      await convertOfficeDocumentToPdf(req.file.path, previewPath);
    }

    const paper = await prisma.paper.create({
      data: {
        ...metadata,
        tags,
        status: PAPER_STATUS.PENDING,
        filePath: path.resolve(req.file.path),
        fileName: req.file.originalname,
        previewPath,
        userId: req.user.id,
      },
    });
    paperCreated = true;

    processPaper(paper.id).catch((error) => {
      console.error(`[processing] paper ${paper.id} could not be queued:`, error);
    });
    res.status(201).json({ paper: presentPaper(paper, req.user.id) });
  } catch (error) {
    if (!paperCreated) {
      const filesToClean = [req.file.path, previewPath].filter(Boolean);
      await Promise.all(filesToClean.map((filePath) => unlink(filePath).catch((cleanupError) => {
        if (cleanupError.code !== "ENOENT") console.error("[upload] temporary file cleanup failed:", cleanupError);
      })));
    }
    throw error;
  }
}

export async function getPaper(req, res) {
  const paper = await getAccessiblePaper(req.params.id);
  res.json({ paper: presentPaper(paper, req.user.id) });
}

export async function updatePaper(req, res) {
  const paper = await getOwnedPaper(req.user.id, req.params.id);
  const update = parse(patchSchema, req.body ?? {});
  const updated = await prisma.paper.update({
    where: { id: paper.id },
    data: update,
  });
  res.json({ paper: presentPaper(updated, req.user.id) });
}

export async function deletePaper(req, res) {
  const paper = await getOwnedPaper(req.user.id, req.params.id);
  await prisma.paper.delete({ where: { id: paper.id } });
  const storedFiles = new Set([paper.filePath, paper.previewPath].filter(Boolean));
  await Promise.all([...storedFiles].map((filePath) => unlink(filePath).catch((error) => {
    if (error.code !== "ENOENT") console.error(`[papers] deleted paper ${paper.id}, but its file could not be removed:`, error);
  })));
  res.status(204).end();
}

export async function downloadPaper(req, res, next) {
  try {
    const paper = await getAccessiblePaper(req.params.id);
    res.download(paper.filePath, paper.fileName, (error) => {
      if (!error) return;
      if (error.code === "ENOENT") return next(new HttpError(404, "Document file not found."));
      return next(error);
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadPaperPreview(req, res, next) {
  try {
    const paper = await getAccessiblePaper(req.params.id);
    const isPdf = path.extname(paper.fileName).toLowerCase() === ".pdf";
    const previewPath = paper.previewPath ?? (isPdf ? paper.filePath : null);
    if (!previewPath) throw new HttpError(404, "PDF preview not found.");

    res.download(previewPath, `${path.parse(paper.fileName).name}.pdf`, (error) => {
      if (!error) return;
      if (error.code === "ENOENT") return next(new HttpError(404, "PDF preview not found."));
      return next(error);
    });
  } catch (error) {
    next(error);
  }
}

export async function getPaperContent(req, res) {
  const paper = await getAccessiblePaper(req.params.id);
  const extension = path.extname(paper.fileName).toLowerCase();
  if (![".docx", ".txt", ".md"].includes(extension)) {
    throw new HttpError(400, "This document format cannot be previewed as text.");
  }

  try {
    const content = await extractTextFromFile(paper.filePath);
    res.json({ content });
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Document file not found.");
    throw error;
  }
}
