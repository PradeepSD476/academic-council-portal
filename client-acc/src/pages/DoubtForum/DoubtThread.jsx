import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowBigUp, ChevronLeft, CircleCheck, Eye, EyeOff, Flag, Lock, LockOpen, MessageCircle, MessageSquare, Pencil, Pin, RotateCcw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { apiError, doubtApi } from "../../api/doubtApi";
import { Markdown, MarkdownEditor } from "../../components/Markdown";
import { buildImageMap } from "../../lib/markdown";
import { AuthorAvatar, AuthorLine, DoubtBadges, ReportDialog } from "./shared";

const ACTION = "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
const PRIMARY = "rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer";
const SECONDARY = "rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer";

export default function DoubtThread() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [doubt, setDoubt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  const [answerText, setAnswerText] = useState("");
  const [posting, setPosting] = useState(false);
  const [editorKey, setEditorKey] = useState(0);

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [reportTarget, setReportTarget] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await doubtApi.getDoubt(id);
      setDoubt(res.data.data);
      setMissing(false);
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 400) setMissing(true);
      else toast.error(apiError(err, "Could not load this doubt."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // Run an action, show its message, then refresh the thread.
  const act = async (request, { reload = true } = {}) => {
    try {
      const res = await request();
      if (res?.data?.message) toast.success(res.data.message);
      if (reload) await load();
      return res;
    } catch (err) {
      toast.error(apiError(err));
      return null;
    }
  };

  const voteDoubt = async () => {
    const res = await act(() => doubtApi.toggleVote(doubt.id), { reload: false });
    if (res) setDoubt((prev) => ({ ...prev, ...res.data.data }));
  };

  const voteAnswer = async (answer) => {
    const res = await act(() => doubtApi.toggleAnswerVote(answer.id), { reload: false });
    if (res) {
      setDoubt((prev) => ({
        ...prev,
        answers: prev.answers.map((a) => (a.id === answer.id ? { ...a, ...res.data.data } : a)),
      }));
    }
  };

  const deleteDoubt = async () => {
    if (!window.confirm("Delete this doubt and all its answers? This cannot be undone.")) return;
    const res = await act(() => doubtApi.deleteDoubt(doubt.id), { reload: false });
    if (res) navigate("/dashboard/doubts");
  };

  const deleteAnswer = (answer) => {
    if (!window.confirm("Delete this answer? This cannot be undone.")) return;
    act(() => doubtApi.deleteAnswer(answer.id));
  };

  const submitAnswer = async (event) => {
    event.preventDefault();
    if (!answerText.trim()) return toast.error("Write an answer first.");
    setPosting(true);
    const res = await act(() => doubtApi.addAnswer(doubt.id, answerText.trim()));
    setPosting(false);
    if (res) {
      setAnswerText("");
      setEditorKey((k) => k + 1); // fresh editor (back on the Write tab)
    }
  };

  const saveEdit = async (answer) => {
    if (!editText.trim()) return toast.error("Answer cannot be empty.");
    const res = await act(() => doubtApi.updateAnswer(answer.id, editText.trim()));
    if (res) setEditingId(null);
  };

  const sendReport = async (reason) => {
    const payload = reportTarget.type === "doubt" ? { doubtId: reportTarget.id, reason } : { answerId: reportTarget.id, reason };
    const res = await act(() => doubtApi.report(payload), { reload: false });
    if (res) setReportTarget(null);
  };

  const BackLink = (
    <button
      type="button"
      onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/dashboard/doubts"))}
      aria-label="Back to all doubts"
      className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
    >
      <ChevronLeft size={18} aria-hidden="true" />
    </button>
  );

  if (loading && !doubt) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" aria-hidden="true">
        <div className="h-8 w-8 animate-pulse rounded-md bg-slate-100" />
        <div className="h-7 w-3/4 animate-pulse rounded bg-slate-100" />
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-3 w-full animate-pulse rounded bg-slate-100" />)}
      </div>
    );
  }

  if (missing || !doubt) {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center">
        <p className="text-[15px] font-semibold text-slate-900">This doubt does not exist or was removed.</p>
        <Link to="/dashboard/doubts" className="mt-4 inline-block text-[13px] font-semibold text-[var(--color-secondary)] hover:underline">Back to the Doubt Forum</Link>
      </div>
    );
  }

  const resolved = doubt.status === "RESOLVED";
  const canAnswer = !doubt.isLocked || doubt.canModerate;
  const visibleAnswers = doubt.answers.filter((a) => !a.isHidden).length;

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      {BackLink}

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5"><DoubtBadges doubt={doubt} /></div>
        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900">{doubt.title}</h1>
        <div className="flex items-center gap-3">
          <AuthorAvatar author={doubt.author} className="h-9 w-9 text-sm" />
          <AuthorLine author={doubt.author} date={doubt.createdAt} />
        </div>
      </header>

      <Markdown source={doubt.body} />

      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 pb-6">
        <UpvoteButton count={doubt.voteCount} active={doubt.hasVoted} onClick={voteDoubt} disabled={doubt.isHidden} />
        <a href="#answers" className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] text-slate-600 hover:bg-slate-100 hover:text-slate-900">
          <MessageSquare size={15} aria-hidden="true" /> {visibleAnswers}
        </a>
        <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />
        {doubt.canEdit && (
          <>
            <button type="button" className={ACTION} onClick={() => act(() => doubtApi.setStatus(doubt.id, resolved ? "OPEN" : "RESOLVED"))}>
              {resolved ? <RotateCcw size={14} aria-hidden="true" /> : <CircleCheck size={14} aria-hidden="true" />}
              {resolved ? "Reopen" : "Mark resolved"}
            </button>
            <IconAction label="Edit" onClick={() => navigate(`/dashboard/doubts/${doubt.id}/edit`)}><Pencil size={15} aria-hidden="true" /></IconAction>
            <IconAction label="Delete" danger onClick={deleteDoubt}><Trash2 size={15} aria-hidden="true" /></IconAction>
          </>
        )}
        <IconAction label="Report" onClick={() => setReportTarget({ type: "doubt", id: doubt.id })}><Flag size={15} aria-hidden="true" /></IconAction>
      </div>

      {doubt.canModerate && (
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50/60 p-2">
          <span className="px-1.5 text-xs font-semibold text-indigo-700">Moderator</span>
          <button type="button" className={ACTION} onClick={() => act(() => doubtApi.moderateDoubt(doubt.id, { isPinned: !doubt.isPinned }))}>
            <Pin size={14} aria-hidden="true" /> {doubt.isPinned ? "Unpin" : "Pin"}
          </button>
          <button type="button" className={ACTION} onClick={() => act(() => doubtApi.moderateDoubt(doubt.id, { isLocked: !doubt.isLocked }))}>
            {doubt.isLocked ? <LockOpen size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />} {doubt.isLocked ? "Unlock" : "Lock"}
          </button>
          <button type="button" className={ACTION} onClick={() => act(() => doubtApi.moderateDoubt(doubt.id, { isHidden: !doubt.isHidden }))}>
            {doubt.isHidden ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />} {doubt.isHidden ? "Unhide" : "Hide"}
          </button>
        </div>
      )}

      <section id="answers" aria-labelledby="answers-heading" className="scroll-mt-24 space-y-4">
        <h2 id="answers-heading" className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
          <MessageCircle size={16} className="text-slate-400" aria-hidden="true" />
          Answers ({visibleAnswers})
        </h2>

        {canAnswer ? (
          <form onSubmit={submitAnswer} className="space-y-2">
            <label htmlFor="answer-body" className="sr-only">Your answer</label>
            <MarkdownEditor key={editorKey} id="answer-body" value={answerText} onChange={setAnswerText} rows={5} allowFiles placeholder="Share what you know. Markdown, images and attached files are supported." />
            <div className="flex justify-end">
              <button type="submit" disabled={posting} className={PRIMARY}>{posting ? "Posting…" : "Post answer"}</button>
            </div>
          </form>
        ) : (
          <p className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] text-slate-600">
            <Lock size={14} aria-hidden="true" /> A moderator has locked this discussion. New answers are closed.
          </p>
        )}

        {doubt.answers.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-slate-500">No answers yet. If you know this one, help out.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {doubt.answers.map((answer) => (
              <li key={answer.id} className={`flex gap-3 py-4 ${answer.isAccepted ? "-mx-3 rounded-lg border-l-2 border-emerald-500 bg-emerald-50/50 px-3" : ""} ${answer.isHidden ? "opacity-60" : ""}`}>
                <AuthorAvatar author={answer.author} className="h-8 w-8 text-xs" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AuthorLine author={answer.author} date={answer.createdAt} verb="answered" />
                    {answer.isAccepted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                        <CircleCheck size={11} aria-hidden="true" /> Accepted answer
                      </span>
                    )}
                    {answer.isHidden && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                        <EyeOff size={11} aria-hidden="true" /> Hidden from students
                      </span>
                    )}
                  </div>

                  {editingId === answer.id ? (
                    <div className="mt-2 space-y-2">
                      <MarkdownEditor value={editText} onChange={setEditText} rows={6} allowFiles initialImages={buildImageMap(answer.rawBody, answer.body)} />
                      <div className="flex justify-end gap-2">
                        <button type="button" className={SECONDARY} onClick={() => setEditingId(null)}>Cancel</button>
                        <button type="button" className={PRIMARY} onClick={() => saveEdit(answer)}>Save</button>
                      </div>
                    </div>
                  ) : (
                    <Markdown source={answer.body} className="mt-1.5" />
                  )}

                  {editingId !== answer.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <button
                        type="button"
                        onClick={() => voteAnswer(answer)}
                        disabled={answer.isHidden}
                        aria-pressed={answer.hasVoted}
                        aria-label={`${answer.hasVoted ? "Remove upvote" : "Upvote answer"} (${answer.voteCount})`}
                        className={`inline-flex items-center gap-1 cursor-pointer hover:text-slate-900 disabled:cursor-not-allowed ${answer.hasVoted ? "font-semibold text-[var(--color-secondary)]" : ""}`}
                      >
                        <ArrowBigUp size={16} fill={answer.hasVoted ? "currentColor" : "none"} strokeWidth={answer.hasVoted ? 0 : 1.5} aria-hidden="true" />
                        {answer.voteCount}
                      </button>
                      {doubt.canEdit && !answer.isHidden && (
                        <TextAction onClick={() => act(() => doubtApi.toggleAccept(answer.id))}>
                          <CircleCheck size={13} aria-hidden="true" /> {answer.isAccepted ? "Un-accept" : "Accept"}
                        </TextAction>
                      )}
                      {answer.canEdit && (
                        <>
                          <TextAction onClick={() => { setEditText(answer.rawBody); setEditingId(answer.id); }}><Pencil size={13} aria-hidden="true" /> Edit</TextAction>
                          <TextAction danger onClick={() => deleteAnswer(answer)}><Trash2 size={13} aria-hidden="true" /> Delete</TextAction>
                        </>
                      )}
                      <TextAction onClick={() => setReportTarget({ type: "answer", id: answer.id })}><Flag size={13} aria-hidden="true" /> Report</TextAction>
                      {doubt.canModerate && (
                        <TextAction onClick={() => act(() => doubtApi.moderateAnswer(answer.id, !answer.isHidden))}>
                          {answer.isHidden ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />} {answer.isHidden ? "Unhide" : "Hide"}
                        </TextAction>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} onSubmit={sendReport} />
    </article>
  );
}

function UpvoteButton({ count, active, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={`${active ? "Remove upvote" : "Upvote"} (${count})`}
      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${active
        ? "border-[var(--color-secondary)]/30 bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]"
        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
    >
      <ArrowBigUp size={17} fill={active ? "currentColor" : "none"} strokeWidth={active ? 0 : 1.5} aria-hidden="true" />
      {count}
    </button>
  );
}

function IconAction({ label, danger = false, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer ${danger ? "hover:text-rose-600" : "hover:text-slate-900"}`}
    >
      {children}
    </button>
  );
}

function TextAction({ danger = false, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 cursor-pointer ${danger ? "hover:text-rose-600" : "hover:text-slate-900"}`}>
      {children}
    </button>
  );
}
