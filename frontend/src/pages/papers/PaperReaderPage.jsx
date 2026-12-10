import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Download, ZoomIn, ZoomOut } from "lucide-react";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import { downloadPaperFile } from "../../services/paperService.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export default function PaperReaderPage() {
  const { id } = useParams();
  const [fileResult, setFileResult] = useState({
    key: "",
    url: "",
    error: "",
  });
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [retryKey, setRetryKey] = useState(0);
  const requestKey = `${id}:${retryKey}`;

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    const effectKey = `${id}:${retryKey}`;

    downloadPaperFile(id, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setFileResult({ key: effectKey, url: objectUrl, error: "" });
      })
      .catch((downloadError) => {
        if (!controller.signal.aborted) {
          setFileResult({
            key: effectKey,
            url: "",
            error: getErrorMessage(downloadError),
          });
        }
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, retryKey]);

  const currentFile = fileResult.key === requestKey;
  const loading = !currentFile;
  const pdfUrl = currentFile ? fileResult.url : "";
  const error = currentFile ? fileResult.error : "";
  const pdfSource = pdfUrl
    ? `${pdfUrl}#page=${page}&zoom=${zoom}`
    : undefined;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/papers/${id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Back to paper details
        </Link>
        {pdfUrl && (
          <a
            href={pdfUrl}
            download={`paper-${id}.pdf`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={16} aria-hidden="true" /> Download PDF
          </a>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={!pdfUrl || page <= 1}
            aria-label="Previous page"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Page
            <input
              type="number"
              min="1"
              value={page}
              disabled={!pdfUrl}
              onChange={(event) =>
                setPage(Math.max(1, Number(event.target.value) || 1))
              }
              aria-label="Current PDF page"
              className="w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-center text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-slate-50"
            />
          </label>
          <Button
            variant="secondary"
            size="sm"
            disabled={!pdfUrl}
            aria-label="Next page"
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={!pdfUrl || zoom <= 60}
            aria-label="Zoom out"
            onClick={() => setZoom((current) => Math.max(60, current - 10))}
          >
            <ZoomOut size={16} aria-hidden="true" />
          </Button>
          <span className="min-w-12 text-center text-sm text-slate-600">
            {zoom}%
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!pdfUrl || zoom >= 200}
            aria-label="Zoom in"
            onClick={() => setZoom((current) => Math.min(200, current + 10))}
          >
            <ZoomIn size={16} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="mt-4 min-h-[65vh] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        {loading ? (
          <div role="status" className="flex min-h-[65vh] items-center justify-center text-slate-500">
            Loading PDF...
          </div>
        ) : error ? (
          <div className="p-5">
            <EmptyState
              title="We could not open this PDF"
              description={error}
            >
              <Button onClick={() => setRetryKey((key) => key + 1)}>
                Try again
              </Button>
            </EmptyState>
          </div>
        ) : (
          <iframe
            key={pdfSource}
            src={pdfSource}
            title={`PDF reader for paper ${id}`}
            className="h-[75vh] min-h-[65vh] w-full border-0"
          />
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        PDF display and page controls use your browser&apos;s built-in viewer. If
        your browser cannot display PDFs, download the file to read it.
      </p>
    </div>
  );
}
