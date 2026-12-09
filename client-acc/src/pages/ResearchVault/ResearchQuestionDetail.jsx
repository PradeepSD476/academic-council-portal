import { useContext, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowBigUp, CircleCheck, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../context/auth/authContext";
import { researchVaultApi } from "../../api/researchVaultApi";
import UserAvatar from "../../components/profile/UserAvatar";
import UserLink from "../../components/profile/UserLink";
import AreaTags from "./components/AreaTags";
import { Breadcrumb, DetailMissing, DetailSkeleton } from "./components/detail";
import { SELECT, TAG } from "./components/ui";
import { ADMIN_ROLES, authorLabel, authorName, errorMessage, questionsPath, timeAgo } from "./researchVault";

const payload = (response) => response.data?.data || {};

// One discussion question, like a forum thread: the question with its vote button, then the
// reply box and the replies (accepted answer highlighted), with previous/next links that step
// through the list the student came from.
export default function ResearchQuestionDetail() {
  const { questionId } = useParams();
  const { user } = useContext(AuthContext);
  const [params] = useSearchParams();
  const listSort = params.get("sort") || "newest";
  const tag = params.get("tag") || "";
  const search = params.get("search") || "";
  const status = params.get("status") || "all";
  const [question, setQuestion] = useState(null);
  const [state, setState] = useState("loading");
  const [replies, setReplies] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [replySort, setReplySort] = useState("top");
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [version, setVersion] = useState(0);

  const listQuery = new URLSearchParams({ sort: listSort, status, ...(tag ? { tag } : {}), ...(search ? { search } : {}) }).toString();
  const listPath = `${questionsPath}?${listQuery}`;
  const questionPath = (id) => (id ? `${questionsPath}/${id}?${listQuery}` : null);

  useEffect(() => {
    let alive = true;
    researchVaultApi.getQuestion(questionId, {
      sort: listSort,
      ...(tag ? { tag } : {}),
      ...(search ? { search } : {}),
      ...(status === "needs-reply" ? { unanswered: "true" } : {}),
      ...(status === "resolved" ? { resolved: "true" } : {}),
    })
      .then((res) => {
        if (!alive) return;
        const data = payload(res);
        setQuestion(data);
        setReplies(data.replies || []);
        setCursor(data.replies_next_cursor || null);
        setHasMore(Boolean(data.replies_has_more));
        setReplySort("top");
        setState(data.id ? "ready" : "missing");
      })
      .catch((err) => { if (alive) setState(err.response?.status === 404 ? "missing" : "error"); });
    return () => { alive = false; };
  }, [questionId, listSort, tag, search, status, version]);

  const fetchReplies = async (sort, after) => {
    setLoadingReplies(true);
    try {
      const data = payload(await researchVaultApi.getQuestionReplies(questionId, { sort, limit: 20, ...(after ? { cursor: after } : {}) }));
      const items = Array.isArray(data) ? data : data.items || [];
      setReplies((list) => (after ? [...list, ...items] : items));
      setCursor(data.next_cursor || null);
      setHasMore(Boolean(data.has_more));
    } catch (err) {
      toast.error(errorMessage(err, "Could not load replies."));
    } finally {
      setLoadingReplies(false);
    }
  };

  if (state === "loading") return <DetailSkeleton />;
  if (state !== "ready") return <DetailMissing what="question" missing={state === "missing"} backTo={listPath} backLabel="Back to discussions" />;

  const author = question.uploadedBy || question.author;
  const canAccept = author?.id === user?.id || ADMIN_ROLES.includes(user?.role);
  const hasAccepted = replies.some((r) => r.isAccepted);
  const prev = questionPath(question.previous_id);
  const next = questionPath(question.next_id);

  const voteQuestion = async () => {
    try {
      const data = payload(await researchVaultApi.vote(question.id));
      setQuestion((q) => ({ ...q, voteCount: data.voteCount ?? data.upvotes, hasVoted: data.hasVoted }));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const voteReply = async (id) => {
    try {
      const data = payload(await researchVaultApi.vote(id));
      setReplies((list) => list.map((r) => (r.id === id ? { ...r, voteCount: data.voteCount ?? data.upvotes, hasVoted: data.hasVoted } : r)));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const accept = async (id) => {
    try {
      await researchVaultApi.acceptDiscussionReply(question.id, id);
      toast.success("Answer accepted. The question is marked resolved.");
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const postReply = async (event) => {
    event.preventDefault();
    const content = text.trim();
    if (!content) return;
    setPosting(true);
    try {
      await researchVaultApi.replyToDiscussion(questionId, { content });
      setText("");
      toast.success("Reply posted.");
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const votes = question.voteCount ?? question.upvotes ?? 0;

  return (
    <article className="mx-auto max-w-3xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb trail={[{ label: "Discussions", to: listPath }]} current={question.title} />
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {question.position && question.total && <span>{question.position} of {question.total}</span>}
          <StepLink to={prev} label="Previous question"><ChevronLeft size={16} aria-hidden="true" /></StepLink>
          <StepLink to={next} label="Next question"><ChevronRight size={16} aria-hidden="true" /></StepLink>
        </div>
      </div>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {question.isResolved
            ? <span className={`${TAG} bg-emerald-50 text-emerald-700`}><CircleCheck size={11} aria-hidden="true" /> Resolved</span>
            : <span className={`${TAG} bg-amber-50 text-amber-700`}>Open</span>}
          <AreaTags areas={question.researchAreas} />
        </div>
        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900">{question.title}</h1>
        <div className="flex items-center gap-3">
          <UserAvatar user={{ displayName: authorName(author), photoURL: author?.photoURL }} profileId={author?.id} className="h-9 w-9 rounded-full text-sm" />
          <div>
            <p className="text-[13px] font-semibold text-slate-900"><UserLink userId={author?.id}>{authorLabel(author)}</UserLink>{author?.role === "FACULTY" && <span className={`${TAG} ml-1.5 bg-indigo-50 text-indigo-700`}>Faculty</span>}</p>
            <p className="text-xs text-slate-500">asked {timeAgo(question.createdAt)}</p>
          </div>
        </div>
      </header>

      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-800">{question.content}</p>

      <div className="flex items-center gap-2 border-b border-slate-200 pb-6">
        <VoteButton voted={question.hasVoted} count={votes} onClick={voteQuestion} large />
        <a href="#replies" className="inline-flex h-8 items-center rounded-md px-2.5 text-[13px] text-slate-600 hover:bg-slate-100">
          {question.replyCount || replies.length} {(question.replyCount || replies.length) === 1 ? "reply" : "replies"}
        </a>
      </div>

      <section id="replies" aria-labelledby="replies-heading" className="scroll-mt-24 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="replies-heading" className="text-[15px] font-semibold text-slate-900">Replies ({question.replyCount || replies.length})</h2>
          <select value={replySort} onChange={(e) => { setReplySort(e.target.value); fetchReplies(e.target.value); }} aria-label="Sort replies" className={SELECT}>
            <option value="top">Top</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>

        <form onSubmit={postReply} className="flex gap-3">
          <UserAvatar user={user} className="h-8 w-8 rounded-full text-xs" />
          <div className="min-w-0 flex-1 space-y-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Share what you know…"
              aria-label="Write a reply"
              className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
            />
            <div className="flex justify-end">
              <button type="submit" disabled={posting || !text.trim()} className="rounded-md bg-[var(--color-secondary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
                {posting ? "Posting…" : "Post reply"}
              </button>
            </div>
          </div>
        </form>

        {replies.length === 0 && !loadingReplies ? (
          <p className="py-6 text-center text-[13px] text-slate-500">No replies yet. Be the first to help.</p>
        ) : (
          <ul className="divide-y divide-slate-200 border-t border-slate-200">
            {replies.map((r) => {
              const by = r.uploadedBy || r.author;
              return (
                <li key={r.id} className={`flex gap-3 py-4 ${r.isAccepted ? "-mx-3 border-l-2 border-emerald-500 bg-emerald-50/50 px-3" : ""}`}>
                  <UserAvatar user={{ displayName: authorName(by), photoURL: by?.photoURL }} profileId={by?.id} className="h-8 w-8 rounded-full text-xs" />
                  <div className="min-w-0 flex-1">
                    {r.isAccepted && <p className={`${TAG} mb-1.5 bg-emerald-100 text-emerald-800`}><CircleCheck size={11} aria-hidden="true" /> Accepted answer</p>}
                    <p className="text-[13px] font-semibold text-slate-900">
                      <UserLink userId={by?.id}>{authorLabel(by)}</UserLink>
                      {by?.role === "FACULTY" && <span className={`${TAG} ml-1.5 bg-indigo-50 text-indigo-700`}>Faculty</span>}
                      {by?.id === user?.id && <span className={`${TAG} ml-1.5 bg-sky-50 text-sky-700`}>You</span>}
                    </p>
                    <p className="text-[11px] text-slate-500"><time dateTime={r.createdAt}>{timeAgo(r.createdAt)}</time></p>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{r.content}</p>
                    <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                      <VoteButton voted={r.hasVoted} count={r.voteCount ?? r.upvotes ?? 0} onClick={() => voteReply(r.id)} />
                      {canAccept && !hasAccepted && (
                        <button type="button" onClick={() => accept(r.id)} className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline cursor-pointer">
                          <CircleCheck size={13} aria-hidden="true" /> Accept answer
                        </button>
                      )}
                      {r.childReplyCount > 0 && <span>{r.childReplyCount} repl{r.childReplyCount === 1 ? "y" : "ies"}</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {loadingReplies && <p className="py-3 text-center text-xs text-slate-500">Loading replies…</p>}
        {!loadingReplies && hasMore && (
          <div className="flex justify-center">
            <button type="button" onClick={() => fetchReplies(replySort, cursor)} className="rounded-md border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Load more replies</button>
          </div>
        )}
      </section>

      {(prev || next) && (
        <nav aria-label="More questions" className="grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
          {prev ? (
            <Link to={prev} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-[13px] font-medium text-slate-700 hover:border-[var(--color-secondary)]">
              <ChevronLeft size={15} aria-hidden="true" /> Previous question
            </Link>
          ) : <span className="hidden sm:block" />}
          {next && (
            <Link to={next} className="flex items-center justify-end gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-[13px] font-medium text-slate-700 hover:border-[var(--color-secondary)] sm:col-start-2">
              Next question <ChevronRight size={15} aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}

function VoteButton({ voted, count, onClick, large = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={Boolean(voted)}
      aria-label={voted ? "Remove upvote" : "Upvote"}
      className={large
        ? `inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium cursor-pointer ${voted ? "border-[var(--color-secondary)]/30 bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`
        : `inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 ${voted ? "font-semibold text-[var(--color-secondary)]" : ""}`}
    >
      <ArrowBigUp size={large ? 17 : 16} fill={voted ? "currentColor" : "none"} strokeWidth={voted ? 0 : 1.5} aria-hidden="true" />
      {count}
    </button>
  );
}

function StepLink({ to, label, children }) {
  const cls = "flex h-8 w-8 items-center justify-center rounded-md border";
  if (!to) return <span className={`${cls} border-slate-100 text-slate-300`} aria-hidden="true">{children}</span>;
  return <Link to={to} title={label} aria-label={label} className={`${cls} border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900`}>{children}</Link>;
}
