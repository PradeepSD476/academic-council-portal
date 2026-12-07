// Icon + one line saying why it's empty + an action.
export default function EmptyState({ icon: Icon, title, detail, action, onAction }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
      {Icon && (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-slate-400">
          <Icon size={20} aria-hidden="true" />
        </div>
      )}
      <p className="text-[13px] font-semibold text-slate-900">{title}</p>
      {detail && <p className="mt-1 text-[13px] text-slate-500">{detail}</p>}
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-md border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-secondary)]"
        >
          {action}
        </button>
      )}
    </div>
  );
}
