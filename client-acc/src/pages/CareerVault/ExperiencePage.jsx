import { useCallback, useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowBigUp, Bookmark, ChevronLeft, FileText, Link2, MessageSquare, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../context/auth/authContext";
import { forumApi } from "../../api/forumApi";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import UserAvatar from "../../components/profile/UserAvatar";
import UserLink from "../../components/profile/UserLink";
import OpenRolesChip from "../Careers/components/OpenRolesChip";
import Comments from "./Comments";
import { authorPhoto, fetchExperiences, shortDate, typeLabel, useExperienceActions } from "./experiences";

const LIST_PATH = "/dashboard/career-vault";

// One experience on its own page: title, author, the full write-up, votes, then the discussion.
export default function ExperiencePage() {
  const { id } = useParams();
  const { state, hash } = useLocation();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const careers = useCareersStatus(user?.id);
  // Opened from the list: the row passes the post along, so there's nothing to wait for.
  const passed = state?.experience?.id === Number(id) ? state.experience : null;
  const [post, setPost] = useState(passed);
  const [status, setStatus] = useState(passed ? "ready" : "loading");

  useEffect(() => {
    if (passed) return undefined;
    let cancelled = false;
    setStatus("loading");
    fetchExperiences()
      .then((list) => {
        if (cancelled) return;
        const found = list.find((p) => p.id === Number(id));
        setPost(found || null);
        setStatus(found ? "ready" : "missing");
      })
      .catch(() => { if (!cancelled) setStatus("error"); });
    return () => { cancelled = true; };
  }, [id, passed]);

  // "#comments" links from the list jump straight to the discussion.
  useEffect(() => {
    if (status === "ready" && hash === "#comments") document.getElementById("comments")?.scrollIntoView({ block: "start" });
  }, [status, hash]);

  const update = useCallback((_, change) => setPost((current) => (current ? change(current) : current)), []);
  const actions = useExperienceActions(update, user?.id);

  // Back to wherever the reader came from (keeps the list's filters), or the list itself.
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(LIST_PATH));

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("#")[0]);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link.");
    }
  };

  const deletePost = async () => {
    if (!window.confirm("Delete this experience? This can't be undone.")) return;
    try {
      await forumApi.deletePost(post.id);
      toast.success("Experience deleted");
      navigate(LIST_PATH, { replace: true });
    } catch {
      toast.error("Couldn't delete the experience.");
    }
  };

  if (status === "loading") return <PageSkeleton />;
  if (status !== "ready") {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center">
        <p className="text-[15px] font-semibold text-slate-900">{status === "missing" ? "Experience not found" : "Couldn't load this experience"}</p>
        <p className="mt-1 text-[13px] text-slate-500">{status === "missing" ? "It may have been removed or not published yet." : "Check your connection and try again."}</p>
        <Link to={LIST_PATH} className="mt-4 inline-block text-[13px] font-semibold text-[var(--color-secondary)] hover:underline">Back to Career Vault</Link>
      </div>
    );
  }

  const liked = post.likedBy.includes(user?.id);
  const type = typeLabel(post.experienceType);

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <button
        type="button"
        onClick={goBack}
        aria-label="Back"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>

      <header className="space-y-3">
        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900">{post.title}</h1>
        <div className="flex items-center gap-3">
          <UserAvatar user={{ displayName: post.authorName, photoURL: authorPhoto(post.authorPhoto, post.uploadedById, user) }} profileId={post.uploadedById} className="h-9 w-9 rounded-full text-sm" />
          <div>
            <p className="text-[13px] font-semibold text-slate-900"><UserLink userId={post.uploadedById}>{post.authorName}</UserLink></p>
            <p className="text-xs text-slate-500"><time dateTime={post.createdAt}>{shortDate(post.createdAt)}</time></p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Tag>{post.domain || "Uncategorized"}</Tag>
          {type && <Tag>{type}</Tag>}
          {careers.enabled && post.company && <OpenRolesChip company={post.company} count={post.openRoles} />}
        </div>
      </header>

      <div className="quill-content break-words text-[15px] leading-relaxed text-slate-800" dangerouslySetInnerHTML={{ __html: post.description }} />

      {post.resumeUrl && (
        <a
          href={post.resumeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex max-w-sm items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5 hover:border-slate-300 hover:bg-slate-50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-rose-100 bg-rose-50 text-rose-700">
            <FileText size={16} aria-hidden="true" />
          </span>
          <span>
            <span className="block text-[13px] font-medium text-slate-900">Author's resume</span>
            <span className="block text-xs text-slate-500">PDF · opens in a new tab</span>
          </span>
        </a>
      )}

      <div className="flex items-center gap-1 border-b border-slate-200 pb-6">
        <button
          type="button"
          onClick={() => actions.like(post.id)}
          aria-pressed={liked}
          aria-label={liked ? "Remove upvote" : "Upvote"}
          className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium cursor-pointer ${liked
            ? "border-[var(--color-secondary)]/30 bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
        >
          <ArrowBigUp size={17} fill={liked ? "currentColor" : "none"} strokeWidth={liked ? 0 : 1.5} aria-hidden="true" />
          {post.likes}
        </button>
        <a href="#comments" className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] text-slate-600 hover:bg-slate-100 hover:text-slate-900">
          <MessageSquare size={15} aria-hidden="true" />
          {post.commentCount}
        </a>
        <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />
        <IconButton label={post.isBookmarked ? "Remove bookmark" : "Bookmark"} pressed={post.isBookmarked} onClick={() => actions.bookmark(post.id)}>
          <Bookmark size={15} fill={post.isBookmarked ? "currentColor" : "none"} aria-hidden="true" />
        </IconButton>
        <IconButton label="Copy link" onClick={copyLink}>
          <Link2 size={15} aria-hidden="true" />
        </IconButton>
        {post.uploadedById === user?.id && (
          <IconButton label="Delete experience" onClick={deletePost} danger>
            <Trash2 size={15} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      <Comments
        postId={post.id}
        count={post.commentCount}
        me={user}
        onCountChange={(delta) => setPost((p) => ({ ...p, commentCount: Math.max(0, p.commentCount + delta) }))}
      />
    </article>
  );
}

function Tag({ children }) {
  return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">{children}</span>;
}

function IconButton({ label, pressed, danger = false, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-md cursor-pointer hover:bg-slate-100 ${pressed
        ? "text-[var(--color-secondary)]"
        : danger ? "text-slate-500 hover:text-rose-600" : "text-slate-500 hover:text-slate-900"}`}
    >
      {children}
    </button>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" aria-hidden="true">
      <div className="h-8 w-8 animate-pulse rounded-md bg-slate-100" />
      <div className="h-7 w-3/4 animate-pulse rounded bg-slate-100" />
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 animate-pulse rounded-full bg-slate-100" />
        <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
      </div>
      {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-3 w-full animate-pulse rounded bg-slate-100" />)}
    </div>
  );
}
