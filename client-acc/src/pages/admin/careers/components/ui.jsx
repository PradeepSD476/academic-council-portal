// Small shared building blocks for the careers admin pages (styles follow the Career Vault pages).
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEscapeLayer } from "./escapeLayers";

const STATUS_STYLES = {
  ACTIVE: "text-emerald-700 bg-emerald-50 border-emerald-100",
  CANDIDATE: "text-blue-700 bg-blue-50 border-blue-100",
  MERGED: "text-slate-600 bg-slate-100 border-slate-200",
};

export function StatusChip({ status }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold uppercase tracking-wider ${STATUS_STYLES[status] || STATUS_STYLES.MERGED}`}>
      {status}
    </span>
  );
}

// A plain page title and subtitle, matching the student pages. `icon` is accepted but not drawn.
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-slate-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2 sm:gap-3 self-start sm:self-auto">{children}</div>}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide = false }) {
  useEscapeLayer(onClose); // Escape closes this dialog only when it is the top one (B-41)
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/30 p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`w-full ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"} max-h-[90vh] flex flex-col bg-white rounded-t-xl sm:rounded-xl border border-slate-200 shadow-xl`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] transition";

export const labelClass = "mb-1 block text-[13px] font-medium text-slate-700";

const button = "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-4 py-2 text-[13px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

export const primaryButton = `${button} font-semibold text-white bg-[var(--color-secondary)] hover:opacity-90`;

export const outlineButton = `${button} font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50`;

export const dangerButton = `${button} font-semibold text-white bg-rose-600 hover:bg-rose-700`;

export const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-40 cursor-pointer";

export const cardClass = "rounded-xl border border-slate-200 bg-white";

// Pill used for status / filter tabs across the admin pages: `${tabClass} ${active ? tabOn : tabOff}`.
export const tabClass = "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer";
export const tabOn = "bg-slate-900 text-white";
export const tabOff = "bg-slate-100 text-slate-600 hover:bg-slate-200";

// Uppercase column header row / label text.
export const headClass = "text-[11px] font-semibold uppercase tracking-wider text-slate-500";

export function Skeleton({ rows = 5 }) {
  return (
    <div className="space-y-2" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
      ))}
    </div>
  );
}

// Previous / next footer for paged admin lists.
export function Pager({ page, setPage, hasMore, loading }) {
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">
      <span>Page {page}</span>
      <div className="flex gap-2">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1 || loading} className={`${outlineButton} px-3 py-1.5 text-xs`}>
          <ChevronLeft size={14} aria-hidden="true" /> Previous
        </button>
        <button type="button" onClick={() => setPage((p) => p + 1)} disabled={!hasMore || loading} className={`${outlineButton} px-3 py-1.5 text-xs`}>
          Next <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
