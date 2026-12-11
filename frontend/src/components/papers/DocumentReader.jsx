import { useState } from "react";
import { Link } from "react-router";
import { AlertTriangle, ArrowLeft, Download, Loader2, MessageSquare } from "lucide-react";
import Button from "../common/Button.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { downloadPaperFile } from "../../services/paperService.js";
import { saveBlob } from "../../utils/saveBlob.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export default function DocumentReader({ id, paper, content, loading, error }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  async function handleDownload() {
    setDownloading(true);
    setDownloadError("");
    try {
      const file = await downloadPaperFile(id);
      saveBlob(file, paper.fileName ?? `${paper.title}.txt`);
    } catch (downloadFailure) {
      setDownloadError(getErrorMessage(downloadFailure));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="sticky top-14 z-20 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur lg:top-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/papers/${id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Details
          </Link>
          <p className="min-w-0 flex-1 truncate font-medium text-slate-900">{paper.title}</p>
          <Button variant="ghost" size="sm" onClick={handleDownload} loading={downloading}>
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
      {downloadError && <p role="alert" className="text-sm text-red-600">{downloadError}</p>}

      <div className="min-h-72 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        {loading ? (
          <div role="status" className="flex flex-col items-center gap-3 py-24 text-slate-500">
            <Loader2 className="animate-spin text-brand-600" aria-hidden="true" />
            Loading your document...
          </div>
        ) : error ? (
          <EmptyState icon={AlertTriangle} title="We could not open this document" description={error}>
            <Link
              to={`/papers/${id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back to paper details
            </Link>
          </EmptyState>
        ) : (
          <article className="mx-auto max-w-3xl">
            <h1 className="mb-6 font-display text-2xl font-bold text-slate-900">{paper.title}</h1>
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-700">
              {content}
            </pre>
          </article>
        )}
      </div>
    </div>
  );
}
