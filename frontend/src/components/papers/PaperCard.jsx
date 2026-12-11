import { useState } from "react";
import { Link } from "react-router";
import { Download, Trash2, Eye, Loader2 } from "lucide-react";
import Card from "../common/Card.jsx";
import StatusBadge from "./StatusBadge.jsx";
import { downloadPaperFile } from "../../services/paperService.js";
import { saveBlob } from "../../utils/saveBlob.js";
import { formatDate } from "../../utils/formatters.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export default function PaperCard({ paper, onDelete }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  async function handleDownload() {
    setDownloading(true);
    setDownloadError("");
    try {
      const blob = await downloadPaperFile(paper.id);
      saveBlob(blob, paper.fileName ?? `${paper.title}.pdf`);
    } catch (error) {
      setDownloadError(getErrorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card className="flex flex-col transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 font-semibold text-slate-900">
          {paper.title}
        </h3>
        <StatusBadge status={paper.status} />
      </div>

      <p className="mt-1.5 text-sm text-slate-600">
        {paper.author || "Unknown author"}
      </p>
      <p className="mt-2 text-sm font-medium text-brand-700">
        {paper.unit || "Unit not specified"}
      </p>
      <p className="mt-3 text-xs text-slate-500">
        {paper.year ? `Published ${paper.year} · ` : ""}Uploaded{" "}
        {formatDate(paper.uploadedAt)}
      </p>

      {downloadError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {downloadError}
        </p>
      )}

      <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
        <Link
          to={`/papers/${paper.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand-700"
        >
          <Eye size={16} aria-hidden="true" /> View
        </Link>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          aria-label={`Download ${paper.title}`}
          className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-60"
        >
          {downloading ? (
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <Download size={18} aria-hidden="true" />
          )}
        </button>
        {paper.isOwner && (
          <button
            type="button"
            onClick={() => onDelete(paper)}
            aria-label={`Delete ${paper.title}`}
            className="ml-auto rounded-xl p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    </Card>
  );
}
