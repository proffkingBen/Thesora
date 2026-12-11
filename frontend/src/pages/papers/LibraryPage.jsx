import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Search, Upload, Library, AlertTriangle, SearchX } from "lucide-react";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import PaperCard from "../../components/papers/PaperCard.jsx";
import PaperSkeleton from "../../components/papers/PaperSkeleton.jsx";
import DeletePaperDialog from "../../components/papers/DeletePaperDialog.jsx";
import { usePapers } from "../../hooks/usePapers.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { deletePaper } from "../../services/paperService.js";
import { STATUS_OPTIONS } from "../../utils/paperStatus.js";

const PAGE_SIZE = 9;

const SORT_OPTIONS = {
  newest: { label: "Newest first", sortBy: "createdAt", order: "desc" },
  oldest: { label: "Oldest first", sortBy: "createdAt", order: "asc" },
  title: { label: "Title (A-Z)", sortBy: "title", order: "asc" },
};

const selectClasses =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";

export default function LibraryPage() {
  const [searchParams] = useSearchParams();
  // The dashboard search bar sends people here with ?search=...
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [sort, setSort] = useState("newest");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [paperToDelete, setPaperToDelete] = useState(null);

  const debouncedSearch = useDebounce(search);

  const { papers, totalPages, loading, error, refetch } = usePapers({
    search: debouncedSearch.trim() || undefined, // undefined params are left out of the URL
    status: status || undefined,
    sortBy: SORT_OPTIONS[sort].sortBy,
    order: SORT_OPTIONS[sort].order,
    page,
    limit: PAGE_SIZE,
  });

  const hasFilters = Boolean(debouncedSearch.trim() || status);

  async function handleConfirmDelete(paper) {
    await deletePaper(paper.id); // if this throws, the dialog shows the error
    setPaperToDelete(null);
    // If we just deleted the last paper on this page, step back one page
    if (papers.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      refetch();
    }
  }

  function clearFilters() {
    setSearch("");
    setStatus("");
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Shared Paper Repository
          </h1>
          <p className="mt-1 text-slate-600">
            Past papers contributed by members, ready for everyone to study.
          </p>
        </div>
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
        >
          <Upload size={16} aria-hidden="true" /> Contribute a paper
        </Link>
      </div>

      {/* Search, sort and filter */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, author, or unit"
            aria-label="Search papers by title, author, or unit"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by processing status"
          className={selectClasses}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          aria-label="Sort papers"
          className={selectClasses}
        >
          {Object.entries(SORT_OPTIONS).map(([value, option]) => (
            <option key={value} value={value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* The four states */}
      <div className="mt-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <PaperSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="We could not load the repository"
            description={error}
          >
            <Button onClick={refetch}>Try again</Button>
          </EmptyState>
        ) : papers.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="No papers match"
              description="Try a different search or clear your filters."
            >
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            </EmptyState>
          ) : (
            <EmptyState
              icon={Library}
              title="The repository is waiting for its first paper"
              description="Contribute a past paper so every member can learn from it."
            >
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
              >
                <Upload size={16} aria-hidden="true" /> Contribute a paper
              </Link>
            </EmptyState>
          )
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {papers.map((paper) => (
                <PaperCard
                  key={paper.id}
                  paper={paper}
                  onDelete={setPaperToDelete}
                />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <DeletePaperDialog
        paper={paperToDelete}
        onClose={() => setPaperToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
