import { useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import {
  ArrowLeft,
  BookOpen,
  Download,
  MessageSquare,
  Pencil,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import StatusBadge from "../../components/papers/StatusBadge.jsx";
import EditPaperDialog from "../../components/papers/EditPaperDialog.jsx";
import { usePaper } from "../../hooks/usePaper.js";
import { downloadPaperFile } from "../../services/paperService.js";
import { saveBlob } from "../../utils/saveBlob.js";
import { formatDate } from "../../utils/formatters.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

const primaryLink =
  "inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700";
const secondaryLink =
  "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50";

function BackLink() {
  return (
    <Link to="/library" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700">
      <ArrowLeft size={16} aria-hidden="true" /> Back to library
    </Link>
  );
}

export default function PaperDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { paper, loading, error, refetch } = usePaper(id);

  const [editing, setEditing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  async function handleDownload() {
    setDownloading(true);
    setDownloadError("");
    try {
      const blob = await downloadPaperFile(id);
      saveBlob(blob, paper.fileName ?? `${paper.title}.pdf`);
    } catch (err) {
      setDownloadError(getErrorMessage(err));
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse space-y-4" aria-hidden="true">
        <div className="h-4 w-32 rounded bg-slate-200" />
        <div className="h-9 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-1/3 rounded bg-slate-200" />
        <div className="h-48 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !paper) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <BackLink />
        <EmptyState icon={AlertTriangle} title="We could not load this paper" description={error || "It may have been deleted."}>
          <Button onClick={refetch}>Try again</Button>
        </EmptyState>
      </div>
    );
  }

  const status = String(paper.status ?? "").toUpperCase();
  const inProgress = status === "PENDING" || status === "PROCESSING";
  const failed = status === "FAILED";
  const canChat = !inProgress && !failed;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink />

      {location.state?.justUploaded && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          Paper uploaded. Nice work, your library just got stronger.
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="font-display text-3xl font-bold leading-tight text-slate-900">{paper.title}</h1>
          <StatusBadge status={paper.status} />
        </div>
        <p className="mt-2 text-slate-600">{paper.author || "Unknown author"}</p>
      </div>

      {inProgress && (
        <div role="status" className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
          <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin" aria-hidden="true" />
          Thesora is still reading this paper. This page updates by itself, and the AI chat unlocks when it is ready.
        </div>
      )}
      {failed && (
        <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          Processing failed, so the AI chat is not available for this paper. You can still read and download the document.
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Link to={`/papers/${id}/read`} className={primaryLink}>
          <BookOpen size={16} aria-hidden="true" /> Open document
        </Link>
        {canChat ? (
          <Link to={`/papers/${id}/chat`} className={secondaryLink}>
            <MessageSquare size={16} aria-hidden="true" /> Ask AI
          </Link>
        ) : (
          <span
            aria-disabled="true"
            title="Available once the paper is processed"
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-400"
          >
            <MessageSquare size={16} aria-hidden="true" /> Ask AI
          </span>
        )}
        <Button variant="secondary" onClick={handleDownload} loading={downloading}>
          {!downloading && <Download size={16} aria-hidden="true" />} Download
        </Button>
        {paper.isOwner && (
          <Button variant="ghost" onClick={() => setEditing(true)}>
            <Pencil size={16} aria-hidden="true" /> Edit details
          </Button>
        )}
      </div>
      {downloadError && <p role="alert" className="text-sm text-red-600">{downloadError}</p>}

      <Card>
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-sm text-slate-500">Unit</dt>
            <dd className="mt-1 font-medium text-slate-900">{paper.unit || "Not specified"}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Publication year</dt>
            <dd className="mt-1 font-medium text-slate-900">{paper.year ?? "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Uploaded</dt>
            <dd className="mt-1 font-medium text-slate-900">{formatDate(paper.uploadedAt)}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Status</dt>
            <dd className="mt-1"><StatusBadge status={paper.status} /></dd>
          </div>
        </dl>

        {paper.tags.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-5">
            {paper.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
                {tag}
              </span>
            ))}
          </div>
        )}
      </Card>

      <section aria-labelledby="abstract-heading">
        <h2 id="abstract-heading" className="font-display text-xl font-bold text-slate-900">Abstract</h2>
        {paper.abstract ? (
          <p className="mt-3 max-w-prose whitespace-pre-line leading-relaxed text-slate-700">{paper.abstract}</p>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-slate-500">
            <Info size={16} aria-hidden="true" />
            {paper.isOwner ? "No abstract yet. Add one with Edit details." : "No abstract provided."}
          </p>
        )}
      </section>

      {editing && (
        <EditPaperDialog
          paper={paper}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            refetch();
          }}
        />
      )}
    </div>
  );
}
