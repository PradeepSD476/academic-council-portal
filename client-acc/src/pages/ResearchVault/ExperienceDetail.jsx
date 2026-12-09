import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Building2, ChevronLeft, Clock, FlaskConical, GraduationCap, MessageCircle, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../context/auth/authContext";
import { researchVaultApi } from "../../api/researchVaultApi";
import UserAvatar from "../../components/profile/UserAvatar";
import UserLink from "../../components/profile/UserLink";
import AreaTags from "./components/AreaTags";
import { ConfirmDialog } from "./components/Dialog";
import { StatusTag } from "./components/common";
import { DetailMissing, DetailSkeleton, Fact } from "./components/detail";
import { TAG } from "./components/ui";
import { ADMIN_ROLES, authorLabel, authorName, errorMessage, experienceTypeLabel, facultyPath, guideOf, sectionPath, shortDate, timeAgo } from "./researchVault";

// One research experience, read like a post: author, the facts (lab, guide, duration), the
// story, learnings and outcome, then questions and comments. Admins reach it from the admin
// pages too, so "back" returns there when that's where they came from.
export default function ExperienceDetail() {
  const { experienceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);
  const fromAdmin = location.pathname.startsWith("/admin");
  const listPath = fromAdmin ? "/admin/research-vault" : sectionPath("experiences");
  const [experience, setExperience] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    researchVaultApi.getExperience(experienceId)
      .then((res) => { if (alive) { setExperience(res.data?.data || null); setStatus(res.data?.data ? "ready" : "missing"); } })
      .catch((err) => { if (alive) setStatus(err.response?.status === 404 ? "missing" : "error"); });
    return () => { alive = false; };
  }, [experienceId]);

  if (status === "loading") return <DetailSkeleton />;
  if (status !== "ready") return <DetailMissing what="experience" missing={status === "missing"} backTo={listPath} backLabel="Back to experiences" />;

  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(listPath));
  const guide = guideOf(experience);
  const e = experience;

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <button type="button" onClick={goBack} aria-label="Back" className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer">
        <ChevronLeft size={18} aria-hidden="true" />
      </button>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {e.experienceType && <span className={`${TAG} bg-slate-100 text-slate-700`}>{experienceTypeLabel(e.experienceType)}</span>}
          {e.status && e.status !== "APPROVED" && <StatusTag status={e.status} />}
        </div>
        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900">{e.title}</h1>
        <div className="flex items-center gap-3">
          <UserAvatar user={{ displayName: authorName(e.uploadedBy), photoURL: e.uploadedBy?.photoURL }} profileId={e.uploadedBy?.id} className="h-9 w-9 rounded-full text-sm" />
          <div>
            <p className="text-[13px] font-semibold text-slate-900"><UserLink userId={e.uploadedBy?.id}>{authorLabel(e.uploadedBy)}</UserLink></p>
            <p className="text-xs text-slate-500"><time dateTime={e.createdAt}>{shortDate(e.createdAt)}</time></p>
          </div>
        </div>
      </header>

      {e.status === "REJECTED" && e.reviewNote && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">Reviewer's note: {e.reviewNote}</p>
      )}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <Fact icon={FlaskConical} label="Lab">{e.labName || <span className="text-slate-500">Not stated</span>}</Fact>
        <Fact icon={GraduationCap} label={guide?.external ? "External guide" : "Guide"}>
          {e.faculty?.id && !fromAdmin ? (
            <Link to={facultyPath(e.faculty.id)} className="text-[var(--color-secondary)] hover:underline">{e.faculty.name}</Link>
          ) : guide?.label || <span className="text-slate-500">None</span>}
        </Fact>
        <Fact icon={Building2} label="Department">{e.department || e.faculty?.department || <span className="text-slate-500">Not stated</span>}</Fact>
        <Fact icon={Clock} label="Duration">{e.duration || <span className="text-slate-500">Not stated</span>}</Fact>
      </dl>

      {e.summary && <p className="border-l-2 border-[var(--color-secondary)] pl-4 text-[15px] italic leading-relaxed text-slate-600">{e.summary}</p>}

      {e.prerequisites && (
        <p className="text-[14px] text-slate-700"><span className="font-semibold text-slate-900">Prerequisites: </span>{e.prerequisites}</p>
      )}

      <div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-800">{e.description}</div>

      {e.keyLearnings && (
        <section className="space-y-1.5">
          <h2 className="text-[15px] font-semibold text-slate-900">Key learnings</h2>
          <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-slate-700">{e.keyLearnings}</p>
        </section>
      )}
      {e.outcome && (
        <section className="space-y-1.5 rounded-lg border border-emerald-100 bg-emerald-50/60 p-4">
          <h2 className="text-[15px] font-semibold text-emerald-900">Outcome</h2>
          <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-emerald-900/90">{e.outcome}</p>
        </section>
      )}

      {e.researchAreas?.length > 0 && <div className="border-b border-slate-200 pb-6"><AreaTags areas={e.researchAreas} /></div>}

      <Comments experienceId={experienceId} user={user} />
    </article>
  );
}

// Questions and comments on an experience: the box to write one first, then the thread.
function Comments({ experienceId, user }) {
  const isAdmin = ADMIN_ROLES.includes(user?.role);
  const [comments, setComments] = useState(null);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    let alive = true;
    researchVaultApi.getExperienceComments(experienceId)
      .then((res) => { if (alive) setComments(res.data?.data || []); })
      .catch(() => { if (alive) setComments([]); });
    return () => { alive = false; };
  }, [experienceId]);

  const post = async (event) => {
    event.preventDefault();
    const content = text.trim();
    if (!content) return;
    setPosting(true);
    try {
      const res = await researchVaultApi.commentOnExperience(experienceId, { content });
      setComments((list) => [...(list ?? []), res.data?.data].filter(Boolean));
      setText("");
    } catch (error) {
      toast.error(errorMessage(error, "Could not post your comment."));
    } finally {
      setPosting(false);
    }
  };

  const remove = async () => {
    const target = deleting;
    setDeleting(null);
    try {
      await researchVaultApi.deleteExperienceComment(experienceId, target.id);
      setComments((list) => list.map((c) => (c.id === target.id ? { ...c, content: "[deleted]", deleted: true } : c)));
      toast.success("Comment deleted.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not delete the comment."));
    }
  };

  const count = comments?.filter((c) => !c.deleted).length ?? 0;

  return (
    <section id="comments" aria-labelledby="comments-heading" className="scroll-mt-24 space-y-4">
      <h2 id="comments-heading" className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
        <MessageCircle size={16} className="text-slate-400" aria-hidden="true" /> Questions and comments ({count})
      </h2>

      {user ? (
        <form onSubmit={post} className="flex gap-3">
          <UserAvatar user={user} className="h-8 w-8 rounded-full text-xs" />
          <div className="min-w-0 flex-1 space-y-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              maxLength={5000}
              placeholder="Ask the author something, or say how this helped you…"
              aria-label="Write a comment"
              className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
            />
            <div className="flex justify-end">
              <button type="submit" disabled={posting || !text.trim()} className="rounded-md bg-[var(--color-secondary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
                {posting ? "Posting…" : "Comment"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className="text-[13px] text-slate-500">Log in to join the discussion.</p>
      )}

      {comments === null ? (
        <p className="py-4 text-center text-xs text-slate-500">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-slate-500">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="divide-y divide-slate-200 border-t border-slate-200">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 py-4">
              {c.deleted ? (
                <p className="text-[13px] italic text-slate-400">This comment was deleted.</p>
              ) : (
                <>
                  <UserAvatar user={{ displayName: authorName(c.uploadedBy), photoURL: c.uploadedBy?.photoURL }} profileId={c.uploadedBy?.id} className="h-8 w-8 rounded-full text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-slate-900"><UserLink userId={c.uploadedBy?.id}>{authorLabel(c.uploadedBy)}</UserLink></p>
                    <p className="text-[11px] text-slate-500"><time dateTime={c.createdAt}>{timeAgo(c.createdAt)}</time></p>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{c.content}</p>
                    {(c.uploadedById === user?.id || isAdmin) && (
                      <button type="button" onClick={() => setDeleting(c)} className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 cursor-pointer">
                        <Trash2 size={13} aria-hidden="true" /> Delete
                      </button>
                    )}
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {deleting && (
        <ConfirmDialog title="Delete this comment?" confirmLabel="Delete" cancelLabel="Keep it" onConfirm={remove} onClose={() => setDeleting(null)}>
          It will show as deleted in the thread. This can't be undone.
        </ConfirmDialog>
      )}
    </section>
  );
}
