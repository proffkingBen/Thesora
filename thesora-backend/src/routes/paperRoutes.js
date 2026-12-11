import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../lib/httpError.js";
import { ALLOWED_UPLOAD_EXTENSIONS } from "../lib/fileValidation.js";
import * as papers from "../controllers/paperController.js";

const router = Router();
const uploadsDirectory = path.resolve(process.cwd(), "uploads");
mkdirSync(uploadsDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDirectory,
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase() || ".pdf"}`);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowed = ALLOWED_UPLOAD_EXTENSIONS.includes(ext);
    callback(
      allowed ? null : new HttpError(400, "Unsupported file type. Upload a PDF, DOCX, PPT, PPTX, TXT or MD file."),
      allowed,
    );
  },
});

router.use(requireAuth);
router.get("/", papers.listPapers);
router.post("/", upload.single("file"), papers.uploadPaper);
router.get("/:id/download", papers.downloadPaper);
router.get("/:id/preview", papers.downloadPaperPreview);
router.get("/:id/content", papers.getPaperContent);
router.get("/:id", papers.getPaper);
router.patch("/:id", papers.updatePaper);
router.delete("/:id", papers.deletePaper);

export default router;
