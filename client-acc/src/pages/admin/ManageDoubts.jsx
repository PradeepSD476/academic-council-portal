import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Eye, EyeOff, Lock, Pin, Search, Trash2, LockOpen } from "lucide-react";
import toast from "react-hot-toast";
import UserLink from "../../components/profile/UserLink";
import { apiError, doubtApi } from "../../api/doubtApi";
import { useDebounce } from "../../hooks/useDebounce";
import { AuthorLine, DoubtBadges, Pager } from "../DoubtForum/shared";
import { timeAgo } from "../DoubtForum/constants";
import { Modal, PageHeader, dangerButton, inputClass, outlineButton, tabClass, tabOff, tabOn } from "./careers/components/ui";

const PAGE_SIZE = 10;

const BTN =
  "inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors";
const BTN_DANGER = `${BTN} hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-700`;
const TAG = "rounded-full px-2 py-0.5 text-[11px] font-medium";

const REPORT_TABS = [
  { value: "PENDING", label: "Needs review" },
  { value: "ACTIONED", label: "Actioned" },
  { value: "DISMISSED", label: "Dismissed" },
];

export default function ManageDoubts() {
  const [view, setView] = useState("reports");
  const [stats, setStats] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await doubtApi.getStats();
      setStats(res.data.data);
    } catch (err) {
      toast.error(apiError(err, "Could not load forum stats."));
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const tiles = [
    { label: "Reports to review", value: stats?.pendingReports, alert: stats?.pendingReports > 0 },
    { label: "Open doubts", value: stats?.open },
    { label: "Unanswered", value: stats?.unanswered },
    { label: "Resolved", value: stats?.resolved },
    { label: "Hidden", value: stats?.hidden },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Doubt Forum" subtitle="Review reports and keep discussions tidy." />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {tiles.map((tile) => (
          <div key={tile.label} className={`rounded-xl border bg-white p-4 ${tile.alert ? "border-rose-200" : "border-slate-200"}`}>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{tile.label}</p>
            <p className={`mt-1 text-2xl font-semibold ${tile.alert ? "text-rose-600" : "text-slate-900"}`}>{tile.value ?? "–"}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-6 border-b border-slate-200" role="tablist">
        {[
          { value: "reports", label: `Reports${stats?.pendingReports ? ` (${stats.pendingReports})` : ""}` },
          { value: "discussions", label: "All discussions" },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            onClick={() => setView(tab.value)}
            aria-selected={view === tab.value}
            className={`-mb-px border-b-2 pb-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
              view === tab.value ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === "reports" ? <ReportsPanel onChanged={loadStats} /> : <DiscussionsPanel onChanged={loadStats} />}
    </div>
  );
}

/* ------------------------------- Reports ---------------------------------- */

function ReportsPanel({ onChanged }) {
  const [status, setStatus] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [reports, setReports] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await doubtApi.getReports({ status, page, limit: PAGE_SIZE });
      setReports(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch (err) {
      toast.error(apiError(err, "Could not load reports."));
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (report, data) => {
    try {
      const res = await doubtApi.resolveReport(report.id, data);
      toast.success(res.data.message);
      await load();
      onChanged();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatus(tab.value);
              setPage(1);
            }}
            aria-pressed={status === tab.value}
            className={`${tabClass} ${status === tab.value ? tabOn : tabOff}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {status === "PENDING" ? "Nothing to review. All clear." : "No reports here."}
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li key={report.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className={`${TAG} bg-slate-100 text-slate-700`}>
                  {report.targetType === "DOUBT" ? "Doubt" : "Answer"}
                </span>
                {report.targetHidden && (
                  <span className={`${TAG} bg-rose-50 text-rose-700`}>Hidden</span>
                )}
                <span className="text-slate-500">
                  reported by <UserLink userId={report.reporter?.id} className="font-medium text-slate-700">{report.reporter?.displayName || "Unknown"}</UserLink> · {timeAgo(report.createdAt)}
                </span>
              </div>

              <p className="text-sm text-slate-800">
                <span className="mr-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Reason</span>
                {report.reason}
              </p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-900">{report.threadTitle}</p>
                <p className="text-xs text-slate-600 mt-1">{report.targetExcerpt || "(no text)"}</p>
                <p className="text-[11px] text-slate-400 mt-1.5">posted by <UserLink userId={report.targetAuthor?.id}>{report.targetAuthor?.displayName || "Unknown"}</UserLink></p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/dashboard/doubts/${report.threadId}`} className={BTN}>
                  <ExternalLink size={13} /> Open thread
                </Link>
                {report.status === "PENDING" && (
                  <>
                    <button type="button" className={BTN_DANGER} onClick={() => resolve(report, { status: "ACTIONED", hideContent: true })}>
                      <EyeOff size={13} /> Hide {report.targetType === "DOUBT" ? "doubt" : "answer"}
                    </button>
                    <button type="button" className={BTN} onClick={() => resolve(report, { status: "DISMISSED" })}>
                      Dismiss
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}

/* ----------------------------- Discussions -------------------------------- */

function DiscussionsPanel({ onChanged }) {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput, 350);
  const [page, setPage] = useState(1);
  const [doubts, setDoubts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await doubtApi.getDoubts({ page, limit: PAGE_SIZE, includeHidden: true, ...(search ? { search } : {}) });
      setDoubts(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
    } catch (err) {
      toast.error(apiError(err, "Could not load discussions."));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (request) => {
    try {
      const res = await request();
      toast.success(res.data.message);
      await load();
      onChanged();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const remove = () => {
    const doubt = deleting;
    setDeleting(null);
    run(() => doubtApi.deleteDoubt(doubt.id));
  };

  return (
    <div className="space-y-3">
      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setPage(1);
          }}
          placeholder="Search discussions…"
          aria-label="Search discussions"
          className={`${inputClass} pl-9`}
        />
      </div>

      {loading ? (
        <div className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
      ) : doubts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No discussions found.</div>
      ) : (
        <ul className="space-y-3">
          {doubts.map((doubt) => (
            <li key={doubt.id} className={`space-y-2.5 rounded-xl border border-slate-200 p-4 ${doubt.isHidden ? "bg-slate-50" : "bg-white"}`}>
              <div className="flex flex-wrap items-center gap-1.5">
                <DoubtBadges doubt={doubt} />
                {doubt.pendingReports > 0 && (
                  <span className={`${TAG} bg-rose-50 text-rose-700`}>
                    {doubt.pendingReports} {doubt.pendingReports === 1 ? "report" : "reports"}
                  </span>
                )}
              </div>
              <Link to={`/dashboard/doubts/${doubt.id}`} className="block text-[15px] font-semibold text-slate-900 hover:text-[var(--color-secondary)]">
                {doubt.title}
              </Link>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <AuthorLine author={doubt.author} date={doubt.createdAt} />
                <span className="text-[11px] text-slate-400">
                  {doubt.voteCount} {doubt.voteCount === 1 ? "upvote" : "upvotes"} · {doubt.answerCount} {doubt.answerCount === 1 ? "answer" : "answers"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button type="button" className={BTN} onClick={() => run(() => doubtApi.moderateDoubt(doubt.id, { isPinned: !doubt.isPinned }))}>
                  <Pin size={13} /> {doubt.isPinned ? "Unpin" : "Pin"}
                </button>
                <button type="button" className={BTN} onClick={() => run(() => doubtApi.moderateDoubt(doubt.id, { isLocked: !doubt.isLocked }))}>
                  {doubt.isLocked ? <LockOpen size={13} /> : <Lock size={13} />} {doubt.isLocked ? "Unlock" : "Lock"}
                </button>
                <button type="button" className={BTN} onClick={() => run(() => doubtApi.moderateDoubt(doubt.id, { isHidden: !doubt.isHidden }))}>
                  {doubt.isHidden ? <Eye size={13} /> : <EyeOff size={13} />} {doubt.isHidden ? "Unhide" : "Hide"}
                </button>
                <button type="button" className={BTN_DANGER} onClick={() => setDeleting(doubt)}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      {deleting && (
        <Modal
          title="Delete this discussion?"
          onClose={() => setDeleting(null)}
          footer={<>
            <button type="button" onClick={() => setDeleting(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={remove} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> Delete</button>
          </>}
        >
          <p className="text-sm text-slate-600">"<span className="font-medium text-slate-900">{deleting.title}</span>" and all its answers will be deleted for good.</p>
        </Modal>
      )}
    </div>
  );
}
