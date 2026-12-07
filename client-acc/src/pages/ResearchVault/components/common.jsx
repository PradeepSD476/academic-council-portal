import { ChevronLeft, ChevronRight, Search, UserRoundCheck, UserRoundPlus } from "lucide-react";
import { ConfirmDialog } from "./Dialog";
import { TAG } from "./ui";
import { STATUS_TONES, statusLabel } from "../researchVault";

// A search input with a magnifier icon.
export function SearchBox({ value, onChange, placeholder, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
      />
    </div>
  );
}

// Follow / Following toggle for a faculty member.
export function FollowButton({ following, name, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}
      aria-pressed={following}
      title={following ? `Unfollow ${name}` : `Follow ${name}`}
      className={`relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
        following ? "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      } ${className}`}
    >
      {following ? <UserRoundCheck size={14} aria-hidden="true" /> : <UserRoundPlus size={14} aria-hidden="true" />}
      {following ? "Following" : "Follow"}
    </button>
  );
}

// The "Unfollow X?" confirmation, driven by useFollows().
export function UnfollowDialog({ follows }) {
  const pending = follows.pendingUnfollow;
  if (!pending) return null;
  return (
    <ConfirmDialog title={`Unfollow ${pending.name || "this"}?`} confirmLabel="Unfollow" cancelLabel="Keep following" onConfirm={follows.confirmUnfollow} onClose={follows.cancelUnfollow}>
      Updates from {pending.kind === "faculty" ? "this faculty member" : "this research area"} will stop appearing in your Following feed. You can follow again at any time.
    </ConfirmDialog>
  );
}

export function StatusTag({ status }) {
  return <span className={`${TAG} ${STATUS_TONES[status] || STATUS_TONES.PENDING}`}>{statusLabel(status)}</span>;
}

// Grey placeholder rows while a list loads.
export function ListSkeleton({ rows = 4, className = "h-28" }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => <div key={i} className={`animate-pulse rounded-xl border border-slate-200 bg-white ${className}`} />)}
    </div>
  );
}

export function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const button = "flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
  return (
    <nav aria-label="Pages" className="flex items-center justify-between pt-2 text-[13px] text-slate-500">
      <button type="button" className={button} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={14} aria-hidden="true" /> Previous
      </button>
      <span>Page {page} of {totalPages}</span>
      <button type="button" className={button} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next <ChevronRight size={14} aria-hidden="true" />
      </button>
    </nav>
  );
}
