import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Document, Page, pdfjs } from "react-pdf";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  MessageSquare,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import DocumentReader from "../../components/papers/DocumentReader.jsx";
import { usePaper } from "../../hooks/usePaper.js";
import { usePdfFile } from "../../hooks/usePdfFile.js";
import { usePaperContent } from "../../hooks/usePaperContent.js";
import { downloadPaperFile } from "../../services/paperService.js";
import { saveBlob } from "../../utils/saveBlob.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

// The PDF library does the heavy work in a background "worker" file.
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MIN_SCALE = 0.5;
const MAX_SCALE = 2.5;
const SCALE_STEP = 0.25;
const MAX_PAGE_WIDTH = 900;

const iconButton =
  "rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40";

export default function PdfReaderPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  // Chat source links open the reader at a given page: /papers/1/read?page=4
  const startPage = Number(searchParams.get("page")) || 1;

  const { paper, loading: paperLoading, error: paperError } = usePaper(id);
  const extension = paper?.fileName?.split(".").pop()?.toLowerCase();
  const hasPdfPreview = paper?.hasPdfPreview ?? extension === "pdf";
  const isLegacyTextDocument = !hasPdfPreview && ["docx", "txt", "md"].includes(extension);
  const { file, loading: fileLoading, error: fileError } = usePdfFile(id, Boolean(paper) && hasPdfPreview);
  const { content, loading: contentLoading, error: contentError } = usePaperContent(
    id,
    Boolean(paper) && isLegacyTextDocument,
  );
  const loading = paperLoading || (paper ? (hasPdfPreview ? fileLoading : contentLoading) : false);
  const error = paperError || fileError || contentError;

  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(startPage);
  const [pageInput, setPageInput] = useState(String(startPage));
  const [scale, setScale] = useState(1);
  const [renderError, setRenderError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  // Measure the available width so the page fits phones and desktops alike
  const containerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(700);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (paper && !hasPdfPreview) {
    return (
      <DocumentReader
        id={id}
        paper={paper}
        content={content}
        loading={contentLoading}
        error={isLegacyTextDocument ? contentError : "This document format cannot be previewed."}
      />
    );
  }

  function goToPage(target) {
    const last = numPages ?? 1;
    const clamped = Math.min(Math.max(Math.round(target) || 1, 1), last);
    setPageNumber(clamped);
    setPageInput(String(clamped));
  }

  function handleLoadSuccess({ numPages: total }) {
    setNumPages(total);
    const clamped = Math.min(Math.max(startPage, 1), total);
    setPageNumber(clamped);
    setPageInput(String(clamped));
  }

  async function handleDownload() {
    if (!file) return;
    setDownloading(true);
    setDownloadError("");
    try {
      const originalFile = await downloadPaperFile(id);
      saveBlob(originalFile, paper?.fileName ?? `${paper?.title ?? "paper"}.pdf`);
    } catch (err) {
      setDownloadError(getErrorMessage(err));
    } finally {
      setDownloading(false);
    }
  }

  const pageWidth = Math.min(containerWidth, MAX_PAGE_WIDTH) * scale;
  const ready = file && numPages;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Toolbar */}
      <div className="sticky top-14 z-20 -mx-1 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur lg:top-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            to={`/papers/${id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Details
          </Link>
          <p className="min-w-0 flex-1 truncate font-medium text-slate-900">{paper?.title ?? "Reading..."}</p>

          <div className="flex items-center gap-1">
            <button type="button" onClick={() => goToPage(pageNumber - 1)} disabled={!ready || pageNumber <= 1} aria-label="Previous page" className={iconButton}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                goToPage(Number(pageInput));
              }}
              className="flex items-center gap-1.5 text-sm text-slate-600"
            >
              <label htmlFor="page-input" className="sr-only">Page number</label>
              <input
                id="page-input"
                inputMode="numeric"
                value={pageInput}
                disabled={!ready}
                onChange={(event) => setPageInput(event.target.value)}
                className="w-12 rounded-lg border border-slate-200 px-2 py-1 text-center text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:opacity-50"
              />
              <span aria-live="polite">of {numPages ?? "-"}</span>
            </form>
            <button type="button" onClick={() => goToPage(pageNumber + 1)} disabled={!ready || pageNumber >= numPages} aria-label="Next page" className={iconButton}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setScale((s) => Math.max(MIN_SCALE, s - SCALE_STEP))} disabled={!ready || scale <= MIN_SCALE} aria-label="Zoom out" className={iconButton}>
              <ZoomOut size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setScale(1)}
              disabled={!ready}
              aria-label="Reset zoom"
              className="min-w-14 rounded-lg px-2 py-1 text-sm text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
            >
              {Math.round(scale * 100)}%
            </button>
            <button type="button" onClick={() => setScale((s) => Math.min(MAX_SCALE, s + SCALE_STEP))} disabled={!ready || scale >= MAX_SCALE} aria-label="Zoom in" className={iconButton}>
              <ZoomIn size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={handleDownload} loading={downloading} disabled={!file}>
              {!downloading && <Download size={16} aria-hidden="true" />} Download
            </Button>
            <Link
              to={`/papers/${id}/chat`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand-700"
            >
              <MessageSquare size={16} aria-hidden="true" /> Ask AI
            </Link>
          </div>
        </div>
        {downloadError && <p role="alert" className="mt-2 text-sm text-red-600">{downloadError}</p>}
      </div>

      {/* The page itself. The container is always rendered so we can measure it. */}
      <div ref={containerRef} className="overflow-auto rounded-2xl bg-slate-200/70 p-3 sm:p-5">
        {loading ? (
          <div role="status" className="flex flex-col items-center gap-3 py-24 text-slate-500">
            <Loader2 className="animate-spin text-brand-600" aria-hidden="true" />
            Loading your paper...
          </div>
        ) : error || renderError ? (
          <div className="py-10">
            <EmptyState icon={AlertTriangle} title="We could not open this PDF" description={error || renderError}>
              <Link
                to={`/papers/${id}`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Back to paper details
              </Link>
            </EmptyState>
          </div>
        ) : file ? (
          <Document
            file={file}
            onLoadSuccess={handleLoadSuccess}
            onLoadError={() => setRenderError("The file may be damaged or is not a valid PDF.")}
            loading={
              <div role="status" className="flex flex-col items-center gap-3 py-24 text-slate-500">
                <Loader2 className="animate-spin text-brand-600" aria-hidden="true" />
                Preparing pages...
              </div>
            }
          >
            {/* Only the current page is drawn, so large PDFs stay fast */}
            <div className="mx-auto w-fit shadow-lg">
              <Page pageNumber={pageNumber} width={pageWidth} />
            </div>
          </Document>
        ) : (
          <div role="status" className="flex flex-col items-center gap-3 py-24 text-slate-500">
            <Loader2 className="animate-spin text-brand-600" aria-hidden="true" />
            Loading your paper...
          </div>
        )}
      </div>
    </div>
  );
}
