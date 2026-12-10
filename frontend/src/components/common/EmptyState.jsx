export default function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      {Icon && (
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon size={28} aria-hidden="true" />
        </span>
      )}
      <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
        {title}
      </h2>
      {description && (
        <p className="mt-2 max-w-sm text-slate-600">{description}</p>
      )}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
