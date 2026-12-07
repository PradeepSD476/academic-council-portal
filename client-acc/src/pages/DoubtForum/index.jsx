import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowBigUp, MessageSquare, Plus, Search, User } from "lucide-react";
import toast from "react-hot-toast";
import { apiError, doubtApi } from "../../api/doubtApi";
import { useDebounce } from "../../hooks/useDebounce";
import { DOUBT_CATEGORIES } from "./constants";
import { AuthorAvatar, AuthorLine, DoubtBadges, Pager } from "./shared";

const PAGE_SIZE = 10;

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "OPEN", label: "Open" },
  { value: "RESOLVED", label: "Resolved" },
];

const SORTS = [
  { value: "new", label: "Newest" },
  { value: "top", label: "Most upvoted" },
  { value: "unanswered", label: "Unanswered" },
];

const FIELD = "rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]";
const chip = (active, shrink = false) => `${shrink ? "shrink-0 " : ""}rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${active
  ? "bg-slate-900 text-white"
  : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"}`;

export default function DoubtForum() {
  const navigate = useNavigate();
  const [doubts, setDoubts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput, 350);
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("new");
  const [mine, setMine] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await doubtApi.getDoubts({
        page,
        limit: PAGE_SIZE,
        sort,
        ...(search ? { search } : {}),
        ...(category !== "All" ? { category } : {}),
        ...(status ? { status } : {}),
        ...(mine ? { mine: true } : {}),
      });
      setDoubts(res.data.data || []);
      setTotalPages(res.data.pagination?.totalPages || 1);
      setTotal(res.data.pagination?.total || 0);
    } catch (err) {
      toast.error(apiError(err, "Could not load doubts."));
    } finally {
      setLoading(false);
    }
  }, [page, search, category, status, sort, mine]);

  useEffect(() => {
    load();
  }, [load]);

  // Any filter change goes back to the first page.
  const change = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const handleVote = async (doubt) => {
    try {
      const res = await doubtApi.toggleVote(doubt.id);
      setDoubts((prev) => prev.map((d) => (d.id === doubt.id ? { ...d, ...res.data.data } : d)));
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const filtered = Boolean(search || category !== "All" || status || mine || sort === "unanswered");

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Doubt Forum</h1>
          <p className="mt-1 text-[13px] text-slate-500">Ask anything about life at IIT Patna. Answers come from fellow students and the council.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/dashboard/doubts/ask")}
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-secondary)] px-3.5 py-2 text-[13px] font-semibold text-white hover:opacity-90 cursor-pointer"
        >
          <Plus size={15} aria-hidden="true" /> Ask a doubt
        </button>
      </header>

      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search doubts</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
              placeholder="Search doubts, e.g. duplicate ID card, mess rebate"
              className={`${FIELD} w-full pl-9`}
            />
          </label>
          <div className="flex gap-2">
            <select value={sort} onChange={(e) => change(setSort)(e.target.value)} aria-label="Sort by" className={`${FIELD} cursor-pointer`}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <button
              type="button"
              onClick={() => change(setMine)(!mine)}
              aria-pressed={mine}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-[13px] font-medium cursor-pointer ${mine
                ? "border-[var(--color-secondary)] bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
            >
              <User size={14} aria-hidden="true" /> My doubts
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex gap-1.5" role="group" aria-label="Status">
            {STATUS_TABS.map((tab) => (
              <button key={tab.label} type="button" onClick={() => change(setStatus)(tab.value)} aria-pressed={status === tab.value} className={chip(status === tab.value)}>
                {tab.label}
              </button>
            ))}
          </div>
          <span className="hidden h-4 w-px bg-slate-200 sm:block" aria-hidden="true" />
          <div className="-mx-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Category">
            {["All", ...DOUBT_CATEGORIES].map((c) => (
              <button key={c} type="button" onClick={() => change(setCategory)(c)} aria-pressed={category === c} className={chip(category === c, true)}>
                {c === "All" ? "All categories" : c}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[13px] text-slate-500" aria-live="polite">{loading ? "Loading…" : `${total} ${total === 1 ? "doubt" : "doubts"}`}</p>
      </div>

      {loading && doubts.length === 0 ? (
        <div className="border-t border-slate-200" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 border-b border-slate-200 py-4">
              <div className="h-8 w-8 animate-pulse rounded-full bg-slate-100" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-40 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : doubts.length === 0 ? (
        <div className="border-y border-slate-200 py-14 text-center">
          <MessageSquare size={28} className="mx-auto mb-3 text-slate-300" aria-hidden="true" />
          <p className="text-[13px] font-semibold text-slate-900">{filtered ? "No doubts match these filters." : "No doubts yet."}</p>
          <p className="mt-1 text-[13px] text-slate-500">{filtered ? "Try a different search or clear the filters." : "Be the first to ask one."}</p>
        </div>
      ) : (
        <ul className={`border-t border-slate-200 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          {doubts.map((doubt) => <DoubtRow key={doubt.id} doubt={doubt} onVote={() => handleVote(doubt)} />)}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}

// One doubt in the list, like a forum row: asker and time, title, preview, then votes, answers and tags.
function DoubtRow({ doubt, onVote }) {
  const path = `/dashboard/doubts/${doubt.id}`;
  return (
    <li className={`flex gap-3 border-b border-slate-200 py-4 ${doubt.isPinned ? "bg-blue-50/40 -mx-3 px-3" : ""}`}>
      <AuthorAvatar author={doubt.author} className="mt-0.5 h-8 w-8 text-xs" />
      <div className="min-w-0 flex-1">
        <AuthorLine author={doubt.author} date={doubt.createdAt} />
        <h2 className="mt-0.5 text-[15px] font-semibold leading-snug text-slate-900">
          <Link to={path} className="hover:text-[var(--color-secondary)] focus-visible:underline focus-visible:outline-none">{doubt.title}</Link>
        </h2>
        {doubt.excerpt && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{doubt.excerpt}</p>}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={onVote}
            aria-pressed={doubt.hasVoted}
            aria-label={`${doubt.hasVoted ? "Remove upvote" : "Upvote"} (${doubt.voteCount})`}
            className={`inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 ${doubt.hasVoted ? "font-semibold text-[var(--color-secondary)]" : ""}`}
          >
            <ArrowBigUp size={16} fill={doubt.hasVoted ? "currentColor" : "none"} strokeWidth={doubt.hasVoted ? 0 : 1.5} aria-hidden="true" />
            {doubt.voteCount}
          </button>
          <Link to={path} className={`inline-flex items-center gap-1 hover:text-slate-900 ${doubt.answerCount ? "" : "text-slate-400"}`}>
            <MessageSquare size={14} aria-hidden="true" />
            {doubt.answerCount} {doubt.answerCount === 1 ? "answer" : "answers"}
          </Link>
          <DoubtBadges doubt={doubt} />
        </div>
      </div>
    </li>
  );
}
