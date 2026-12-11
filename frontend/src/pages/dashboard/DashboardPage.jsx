import { useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Search,
  Upload,
  Library,
  Sparkles,
  AlertTriangle,
  FileText,
  CalendarClock,
} from "lucide-react";
import Card from "../../components/common/Card.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import StatusBadge from "../../components/papers/StatusBadge.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { usePapers } from "../../hooks/usePapers.js";
import { formatDate, getGreeting } from "../../utils/formatters.js";

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  // One request: the 5 most recent papers, plus the total count
  const { papers, total, loading, error, refetch } = usePapers({
    sortBy: "createdAt",
    order: "desc",
    page: 1,
    limit: 5,
  });

  const fullName = user?.fullName ?? user?.name ?? "";
  const firstName = fullName.split(" ")[0] || "there";

  function handleSearch(event) {
    event.preventDefault(); // stop the browser's full-page form submit
    navigate(`/library?search=${encodeURIComponent(query.trim())}`);
  }

  const isRepositoryEmpty = !loading && !error && total === 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome and quick actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-slate-600">
            {isRepositoryEmpty
              ? "Help the community get started by adding a past paper."
              : "Ready for a good study session?"}
          </p>
        </div>
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
        >
          <Upload size={16} aria-hidden="true" /> Quick upload
        </Link>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} role="search" className="relative">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search shared papers by title, author, or unit"
          aria-label="Search shared papers by title, author, or unit"
          className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
        />
      </form>

      {error ? (
        <EmptyState
          icon={AlertTriangle}
          title="We could not load your dashboard"
          description={error}
        >
          <Button onClick={refetch}>Try again</Button>
        </EmptyState>
      ) : isRepositoryEmpty ? (
        <EmptyState
          icon={Sparkles}
          title="The shared repository is ready"
          description="Contribute a past paper so members can study and ask questions about it."
        >
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Upload size={16} aria-hidden="true" /> Contribute the first paper
          </Link>
        </EmptyState>
      ) : (
        <>
          {/* Stats */}
          <div className="grid gap-5 sm:grid-cols-3">
            <Card className="flex items-center gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <FileText size={22} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm text-slate-500">Papers in repository</p>
                <p className="font-display text-2xl font-bold text-slate-900">
                  {loading ? "..." : total}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <CalendarClock size={22} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm text-slate-500">Last upload</p>
                <p className="font-display text-2xl font-bold text-slate-900">
                  {loading ? "..." : formatDate(papers[0]?.uploadedAt)}
                </p>
              </div>
            </Card>
            <Card className="bg-aura-100 border-aura-400/40">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-900">
                <Sparkles size={14} aria-hidden="true" /> Today&apos;s focus
              </p>
              <p className="mt-1 text-sm text-amber-900">
                Pick one paper and ask the AI three questions about it.
              </p>
            </Card>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Recent papers */}
            <section className="lg:col-span-2" aria-labelledby="recent-heading">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="recent-heading"
                  className="font-display text-xl font-bold text-slate-900"
                >
                  Recent community uploads
                </h2>
                <Link
                  to="/library"
                  className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
                >
                  <Library size={14} aria-hidden="true" /> View all
                </Link>
              </div>
              <Card className="divide-y divide-slate-100 p-0">
                {loading
                  ? Array.from({ length: 3 }, (_, i) => (
                      <div
                        key={i}
                        className="animate-pulse p-4"
                        aria-hidden="true"
                      >
                        <div className="h-4 w-2/3 rounded bg-slate-200" />
                        <div className="mt-2 h-3 w-1/3 rounded bg-slate-200" />
                      </div>
                    ))
                  : papers.map((paper) => (
                      <Link
                        key={paper.id}
                        to={`/papers/${paper.id}`}
                        className="flex items-center justify-between gap-4 p-4 transition hover:bg-slate-50"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {paper.title}
                          </p>
                          <p className="truncate text-sm text-slate-500">
                            {paper.unit || "Unit not specified"} · {paper.author || "Unknown author"}
                          </p>
                        </div>
                        <StatusBadge status={paper.status} />
                      </Link>
                    ))}
              </Card>
            </section>

            {/* Recent activity */}
            <section aria-labelledby="activity-heading">
              <h2
                id="activity-heading"
                className="mb-3 font-display text-xl font-bold text-slate-900"
              >
                Recent activity
              </h2>
              <Card>
                {loading ? (
                  <p className="text-sm text-slate-500">Loading...</p>
                ) : (
                  <ul className="space-y-4">
                    {papers.map((paper) => (
                      <li key={paper.id} className="flex gap-3 text-sm">
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-slate-800">
                            Added to the repository:{" "}
                            <span className="font-medium">{paper.title}</span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDate(paper.uploadedAt)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
