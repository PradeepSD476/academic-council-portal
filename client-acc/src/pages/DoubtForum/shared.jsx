import { useState } from "react";
import { ChevronLeft, ChevronRight, CircleCheck, EyeOff, Lock, Pin, X } from "lucide-react";
import UserAvatar from "../../components/profile/UserAvatar";
import UserLink from "../../components/profile/UserLink";
import { DOUBT_ADMIN_ROLES, timeAgo } from "./constants";

// "Asha · CSE · 2023 · asked 3 hr ago", with a Moderator tag for council members.
export function AuthorLine({ author, date, verb = "asked" }) {
  const isMod = DOUBT_ADMIN_ROLES.includes(author?.role);
  const batch = [author?.branchName, author?.admissionYear].filter(Boolean).join(" · ");
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
      <UserLink userId={author?.id} className="font-medium text-slate-700">{author?.displayName || "Unknown"}</UserLink>
      {isMod && <span className="rounded bg-indigo-50 px-1.5 py-px text-[10px] font-semibold text-indigo-700">Moderator</span>}
      {batch && !isMod && <><span aria-hidden="true">·</span><span>{batch}</span></>}
      <span aria-hidden="true">·</span>
      <span>{verb} {timeAgo(date)}</span>
    </p>
  );
}

export function AuthorAvatar({ author, className = "h-8 w-8 text-xs" }) {
  return <UserAvatar user={{ displayName: author?.displayName || "Unknown", photoURL: author?.photoURL }} profileId={author?.id} className={`rounded-full ${className}`} />;
}

const TAG = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium";

export function StatusBadge({ status }) {
  return status === "RESOLVED" ? (
    <span className={`${TAG} bg-emerald-50 text-emerald-700`}><CircleCheck size={11} aria-hidden="true" /> Resolved</span>
  ) : (
    <span className={`${TAG} bg-amber-50 text-amber-700`}>Open</span>
  );
}

// Status, category and moderation tags for a doubt.
export function DoubtBadges({ doubt }) {
  return (
    <>
      <StatusBadge status={doubt.status} />
      <span className={`${TAG} bg-slate-100 text-slate-600`}>{doubt.category}</span>
      {doubt.isPinned && <span className={`${TAG} bg-blue-50 text-blue-700`}><Pin size={11} aria-hidden="true" /> Pinned</span>}
      {doubt.isLocked && <span className={`${TAG} bg-slate-100 text-slate-700`}><Lock size={11} aria-hidden="true" /> Locked</span>}
      {doubt.isHidden && <span className={`${TAG} bg-rose-50 text-rose-700`}><EyeOff size={11} aria-hidden="true" /> Hidden</span>}
    </>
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

// Small dialog asking why a post is being reported.
export function ReportDialog({ target, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  if (!target) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (reason.trim().length < 5) return;
    setBusy(true);
    await onSubmit(reason.trim());
    setBusy(false);
    setReason("");
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        className="w-full max-w-md space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="report-title" className="text-[15px] font-semibold text-slate-900">Report this {target.type}</h3>
            <p className="mt-0.5 text-[13px] text-slate-500">Moderators will review it. Your name is not shown to the author.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <textarea
          autoFocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          maxLength={500}
          aria-label="Reason"
          placeholder="What is wrong with it? (spam, abusive, wrong information, …)"
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || reason.trim().length < 5}
            className="rounded-md bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? "Sending…" : "Send report"}
          </button>
        </div>
      </form>
    </div>
  );
}
