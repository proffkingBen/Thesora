export default function PaperSkeleton() {
  return (
    <div
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
      aria-hidden="true"
    >
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="mt-3 h-4 w-1/2 rounded bg-slate-200" />
      <div className="mt-6 h-4 w-1/3 rounded bg-slate-200" />
      <div className="mt-6 flex gap-2">
        <div className="h-9 w-20 rounded-xl bg-slate-200" />
        <div className="h-9 w-9 rounded-xl bg-slate-200" />
        <div className="h-9 w-9 rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}
