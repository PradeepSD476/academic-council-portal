import { Fragment, useEffect, useMemo, useState } from "react";
import { Bell, Pin } from "lucide-react";
import { announcementsApi } from "../../api/announcementsApi";
import AnnouncementMessage from "./announcements/AnnouncementMessage";
import { dayLabel, groupByDay } from "./announcements/feed";

const PAGE_SIZE = 15;

// Announcements as a Slack-style channel: newest first, grouped under date dividers, with the
// pinned ones listed at the top.
export default function Announcements() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    announcementsApi.list({ page, limit: PAGE_SIZE }, controller.signal)
      .then((batch) => {
        setItems((current) => (page === 1 ? batch : [...current, ...batch.filter((a) => !current.some((c) => c.id === a.id))]));
        setHasMore(batch.length === PAGE_SIZE);
      })
      .catch((err) => { if (!controller.signal.aborted) setError(err.response?.data?.message || "Unable to load announcements."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, attempt]);

  const groups = useMemo(() => groupByDay(items), [items]);
  const pinned = items.filter((a) => a.isPinned);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Announcements</h1>
        <p className="mt-1 text-[13px] text-slate-500">Circulars, council notices and deadlines from the Academic Office.</p>
      </header>

      {pinned.length > 0 && <PinnedList pinned={pinned} />}

      {error && items.length === 0 ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-[13px] text-rose-700">
          {error}
          <button type="button" onClick={() => setAttempt((v) => v + 1)} className="ml-3 font-semibold underline cursor-pointer">Retry</button>
        </div>
      ) : loading && items.length === 0 ? (
        <FeedSkeleton />
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Bell size={28} className="mb-3 text-slate-300" aria-hidden="true" />
          <p className="text-[13px] font-medium text-slate-900">No announcements yet.</p>
          <p className="mt-1 text-xs text-slate-500">New notices from the council will appear here.</p>
        </div>
      ) : (
        // Edge to edge like a chat channel: cancels the dashboard's page padding.
        <section aria-label="Announcements feed" className="-mx-4 sm:-mx-6 lg:-mx-8">
          {groups.map((group) => (
            <Fragment key={group.key}>
              <DateDivider label={dayLabel(group.date)} />
              {group.items.map((announcement) => (
                <AnnouncementMessage key={announcement.id} announcement={announcement} />
              ))}
            </Fragment>
          ))}
        </section>
      )}

      {error && items.length > 0 && <p role="alert" className="text-center text-xs text-rose-700">{error}</p>}
      {hasMore && items.length > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => (error ? setAttempt((v) => v + 1) : setPage((p) => p + 1))}
            disabled={loading}
            className="rounded-md border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Loading…" : error ? "Try again" : "Load older announcements"}
          </button>
        </div>
      )}
    </div>
  );
}

// A date pill sitting on a full-width rule, like Slack's day separators.
function DateDivider({ label }) {
  return (
    <div className="relative my-3 flex justify-center" role="separator" aria-label={label}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-slate-200" aria-hidden="true" />
      <span className="relative rounded-full border border-slate-200 bg-white px-3 py-0.5 text-xs font-semibold text-slate-700 shadow-xs">{label}</span>
    </div>
  );
}

function PinnedList({ pinned }) {
  return (
    <section aria-label="Pinned announcements" className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
      <h2 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-800">
        <Pin size={12} className="rotate-45" aria-hidden="true" />
        Pinned
      </h2>
      <ul className="space-y-1">
        {pinned.map((a) => (
          <li key={a.id}>
            <a
              href={`#announcement-${a.id}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(`announcement-${a.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="block truncate text-[13px] font-medium text-slate-800 hover:text-slate-950 hover:underline"
            >
              {a.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex gap-3">
          <div className="h-9 w-9 animate-pulse rounded-md bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
