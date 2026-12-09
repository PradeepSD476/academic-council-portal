import { useContext, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowBigUp, CircleCheck, MessageSquare, MessagesSquare, PenSquare, SearchX } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../context/auth/authContext";
import { researchVaultApi } from "../../api/researchVaultApi";
import UserAvatar from "../../components/profile/UserAvatar";
import UserLink from "../../components/profile/UserLink";
import EmptyState from "../Careers/components/EmptyState";
import AreaTags from "./components/AreaTags";
import { Dialog } from "./components/Dialog";
import { ListSkeleton, SearchBox } from "./components/common";
import VaultHeader from "./components/VaultHeader";
import { HINT, INPUT, LABEL, PRIMARY, SECONDARY, SELECT, TAG, chip } from "./components/ui";
import { authorLabel, authorName, errorMessage, listOf, timeAgo } from "./researchVault";

const PAGE_SIZE = 20;
const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "replies", label: "Most replies" },
  { value: "upvoted", label: "Most upvoted" },
  { value: "unanswered", label: "Unanswered first" },
];
const STATUSES = [
  { value: "all", label: "All" },
  { value: "needs-reply", label: "Needs a reply" },
  { value: "resolved", label: "Resolved" },
];

const totalOf = (response) => {
  if (typeof response?.data?.pagination?.total === "number") return response.data.pagination.total;
  const data = response?.data?.data;
  if (typeof data?.total === "number") return data.total;
  return Array.isArray(data) ? data.length : 0;
};

// Research Vault discussions: questions from students and answers from seniors and faculty,
// as a forum list. Filters live in the URL so they survive a refresh and the question page
// can step through the same list.
export default function ResearchQuestionList() {
  const { user } = useContext(AuthContext);
  const [params, setParams] = useSearchParams();
  const [areas, setAreas] = useState([]);
  const [searchInput, setSearchInput] = useState(params.get("search") || "");
  const search = params.get("search") || "";
  const sort = params.get("sort") || "newest";
  const tag = params.get("tag") || "";
  const status = params.get("status") || "all";
  const [questions, setQuestions] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [version, setVersion] = useState(0);

  const setParam = (key, value, fallback = "") => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value && value !== fallback) next.set(key, value);
    else next.delete(key);
    return next;
  }, { replace: true });

  useEffect(() => {
    researchVaultApi.getAreas().then((res) => setAreas(listOf(res))).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setParam("search", searchInput.trim()), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text should trigger this
  }, [searchInput]);

  const query = (pageNo) => ({
    page: pageNo,
    limit: PAGE_SIZE,
    sort,
    ...(search ? { search } : {}),
    ...(tag ? { tag } : {}),
    ...(status === "needs-reply" ? { unanswered: "true" } : {}),
    ...(status === "resolved" ? { resolved: "true" } : {}),
  });
  const moreAfter = (response, pageNo, count) => {
    const pagination = response?.data?.pagination;
    return Boolean(pagination?.hasNext || pageNo * PAGE_SIZE < count);
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    researchVaultApi.getQuestions(query(1))
      .then((res) => {
        if (!alive) return;
        const count = totalOf(res);
        setQuestions(listOf(res));
        setTotal(count);
        setPage(1);
        setHasMore(moreAfter(res, 1, count));
      })
      .catch((err) => { if (alive) setError(errorMessage(err, "Could not load discussions.")); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- query() is built from these values
  }, [search, sort, tag, status, version]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await researchVaultApi.getQuestions(query(page + 1));
      const count = totalOf(res);
      setQuestions((list) => [...list, ...listOf(res)]);
      setPage(page + 1);
      setTotal(count);
      setHasMore(moreAfter(res, page + 1, count));
    } catch (err) {
      toast.error(errorMessage(err, "Could not load more questions."));
    } finally {
      setLoadingMore(false);
    }
  };

  const questionUrl = (id) => {
    const q = new URLSearchParams({ sort, status });
    if (tag) q.set("tag", tag);
    if (search) q.set("search", search);
    return `/dashboard/research-vault/questions/${id}?${q}`;
  };
  const filtered = search || tag || status !== "all" || sort !== "newest";
  const clearFilters = () => { setSearchInput(""); setParams({}, { replace: true }); };

  let body;
  if (loading) body = <ListSkeleton rows={5} className="h-24" />;
  else if (error) body = <EmptyState icon={SearchX} title="Discussions could not be loaded." detail={error} action="Retry" onAction={() => setVersion((v) => v + 1)} />;
  else if (questions.length === 0) {
    body = filtered
      ? <EmptyState icon={SearchX} title="No questions match these filters." action="Clear filters" onAction={clearFilters} />
      : <EmptyState icon={MessagesSquare} title="No questions yet." detail="Ask about labs, applications or research careers." action="Ask a question" onAction={() => setAsking(true)} />;
  } else {
    body = (
      <ul className="border-t border-slate-200">
        {questions.map((q) => <QuestionRow key={q.id} question={q} href={questionUrl(q.id)} mine={(q.uploadedBy || q.author)?.id === user?.id} />)}
      </ul>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      <VaultHeader
        active="discussions"
        subtitle="Questions and answers about research, from students, seniors and faculty."
        action={<button type="button" onClick={() => setAsking(true)} className={PRIMARY}><PenSquare size={15} aria-hidden="true" /> Ask a question</button>}
      />

      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={searchInput} onChange={setSearchInput} placeholder="Search questions" className="flex-1" />
          <select value={tag} onChange={(e) => setParam("tag", e.target.value)} aria-label="Research area" className={`${SELECT} sm:w-48`}>
            <option value="">All research areas</option>
            {areas.map((a) => <option key={a.id || a.slug} value={a.slug || a.name}>{a.name}</option>)}
          </select>
          <select value={sort} onChange={(e) => setParam("sort", e.target.value, "newest")} aria-label="Sort" className={`${SELECT} sm:w-44`}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2" role="group" aria-label="Status">
            {STATUSES.map((s) => (
              <button key={s.value} type="button" aria-pressed={status === s.value} onClick={() => setParam("status", s.value, "all")} className={chip(status === s.value)}>{s.label}</button>
            ))}
          </div>
          {!loading && !error && <p className="text-[13px] text-slate-500" aria-live="polite">{total} question{total === 1 ? "" : "s"}</p>}
        </div>

        {body}

        {hasMore && !loading && (
          <div className="flex justify-center pt-2">
            <button type="button" disabled={loadingMore} onClick={loadMore} className={SECONDARY}>{loadingMore ? "Loading…" : "Load more"}</button>
          </div>
        )}
      </div>

      {asking && <AskDialog areas={areas} onClose={() => setAsking(false)} onPosted={() => { setAsking(false); setVersion((v) => v + 1); }} />}
    </div>
  );
}

// One question in the list: author and time, title, a preview, then votes, replies and tags.
function QuestionRow({ question: q, href, mine }) {
  const author = q.uploadedBy || q.author;
  return (
    <li className="flex gap-3 border-b border-slate-200 py-4">
      <UserAvatar user={{ displayName: authorName(author), photoURL: author?.photoURL }} profileId={author?.id} className="mt-0.5 h-8 w-8 rounded-full text-xs" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
          <UserLink userId={author?.id} className="font-medium text-slate-700">{authorLabel(author)}</UserLink>
          {mine && <span className={`${TAG} bg-sky-50 text-sky-700`}>You</span>}
          <span aria-hidden="true">·</span>
          <span>asked {timeAgo(q.createdAt)}</span>
        </p>
        <h2 className="mt-0.5 text-[15px] font-semibold leading-snug text-slate-900">
          <Link to={href} className="hover:text-[var(--color-secondary)] focus-visible:underline focus-visible:outline-none">{q.title}</Link>
        </h2>
        {q.content && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{q.content}</p>}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1" title="Upvotes"><ArrowBigUp size={16} strokeWidth={1.5} aria-hidden="true" /> {q.voteCount ?? q.upvotes ?? 0}</span>
          <Link to={`${href}#replies`} className="inline-flex items-center gap-1 hover:text-slate-900" aria-label={`${q.replyCount || 0} replies`}>
            <MessageSquare size={14} aria-hidden="true" /> {q.replyCount || 0}
          </Link>
          {q.isResolved && <span className={`${TAG} bg-emerald-50 text-emerald-700`}><CircleCheck size={11} aria-hidden="true" /> Resolved</span>}
          <AreaTags areas={q.researchAreas} />
        </div>
      </div>
    </li>
  );
}

// "Ask a question": title, details and an optional research area.
function AskDialog({ areas, onClose, onPosted }) {
  const [form, setForm] = useState({ title: "", content: "", area: "" });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await researchVaultApi.submitDiscussion({
        title: form.title.trim(),
        content: form.content.trim(),
        researchAreas: form.area ? [form.area] : [],
        researchAreaIds: [],
      });
      toast.success("Question posted.");
      onPosted();
    } catch (err) {
      toast.error(errorMessage(err, "Could not post your question."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title="Ask a question" subtitle="Seniors and faculty who follow the area will see it." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="ask-title" className={LABEL}>Question <span className="text-rose-500">*</span></label>
          <input id="ask-title" required maxLength={200} value={form.title} onChange={set("title")} placeholder="e.g. How early should I email professors for a summer internship?" className={INPUT} />
        </div>
        <div>
          <label htmlFor="ask-body" className={LABEL}>Details <span className="text-rose-500">*</span></label>
          <textarea id="ask-body" required rows={6} value={form.content} onChange={set("content")} placeholder="Add context so people can give a useful answer." className={`${INPUT} resize-y`} />
        </div>
        <div>
          <label htmlFor="ask-area" className={LABEL}>Research area <span className={HINT}>(optional)</span></label>
          <select id="ask-area" value={form.area} onChange={set("area")} className={`${INPUT} cursor-pointer`}>
            <option value="">None</option>
            {areas.map((a) => <option key={a.id || a.name} value={a.name}>{a.name}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" disabled={busy || !form.title.trim() || !form.content.trim()} className={PRIMARY}>{busy ? "Posting…" : "Post question"}</button>
        </div>
      </form>
    </Dialog>
  );
}
