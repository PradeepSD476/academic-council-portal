import { useEffect, useState } from "react";
import { ArrowDownWideNarrow, MessageCircle, Reply, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { forumApi } from "../../api/forumApi";
import UserAvatar from "../../components/profile/UserAvatar";
import UserLink from "../../components/profile/UserLink";
import RichTextEditor from "./RichTextEditor";
import { authorPhoto, isBlank, shortDate } from "./experiences";

const PAGE_SIZE = 10;

const normalize = (comment) => ({
  ...comment,
  author: comment.user?.displayName || "Unknown",
  replyCount: comment._count?.replies ?? 0,
});

// The discussion under an experience: a comment box, then newest comments first. Replies load
// on demand under each comment. `onCountChange(delta)` keeps the post's comment count in step.
export default function Comments({ postId, count, me, onCountChange }) {
  const [comments, setComments] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    forumApi.getComments(postId, page, PAGE_SIZE)
      .then((res) => {
        if (cancelled) return;
        const batch = (res.data.data || []).map(normalize);
        setComments((current) => (page === 1 ? batch : [...current, ...batch.filter((c) => !current.some((x) => x.id === c.id))]));
        setHasMore(batch.length === PAGE_SIZE);
      })
      .catch(() => { if (!cancelled) toast.error("Couldn't load comments."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [postId, page, reload]);

  // After posting, show the list from the top so the new comment is visible.
  const refresh = () => (page === 1 ? setReload((n) => n + 1) : setPage(1));

  const submit = async () => {
    if (isBlank(draft) || posting) return;
    setPosting(true);
    try {
      await forumApi.addComment({ content: draft.trim(), postId, parentId: null });
      setDraft("");
      onCountChange(1);
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't post your comment.");
    } finally {
      setPosting(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await forumApi.deleteComment(id);
      setComments((list) => list.filter((c) => c.id !== id));
      onCountChange(-1);
    } catch {
      toast.error("Couldn't delete the comment.");
    }
  };

  return (
    <section id="comments" aria-labelledby="comments-heading" className="scroll-mt-24 space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="comments-heading" className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
          <MessageCircle size={16} className="text-slate-400" aria-hidden="true" />
          Comments ({count})
        </h2>
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          <ArrowDownWideNarrow size={13} aria-hidden="true" />
          Newest first
        </span>
      </div>

      <RichTextEditor
        value={draft}
        onChange={setDraft}
        label="Write a comment"
        placeholder="Type comment here…"
        footer={<SubmitButton onClick={submit} disabled={posting || isBlank(draft)}>{posting ? "Posting…" : "Comment"}</SubmitButton>}
      />

      <ul className="divide-y divide-slate-200">
        {comments.map((comment) => (
          <CommentItem key={comment.id} postId={postId} comment={comment} me={me} onDelete={remove} />
        ))}
      </ul>

      {loading && <p className="py-4 text-center text-xs text-slate-500">Loading comments…</p>}
      {!loading && comments.length === 0 && <p className="py-6 text-center text-[13px] text-slate-500">No comments yet. Start the discussion.</p>}
      {!loading && hasMore && (
        <div className="flex justify-center">
          <button type="button" onClick={() => setPage((p) => p + 1)} className="rounded-md border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
            Load more comments
          </button>
        </div>
      )}
    </section>
  );
}

function CommentItem({ postId, comment, me, onDelete }) {
  const [replies, setReplies] = useState(null); // null until first opened
  const [open, setOpen] = useState(false);
  const [replyCount, setReplyCount] = useState(comment.replyCount);
  const [replying, setReplying] = useState(false);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);

  const loadReplies = async () => {
    try {
      const res = await forumApi.getComments(postId, 1, 100, comment.id);
      const list = (res.data.data || []).map(normalize);
      setReplies(list);
      setReplyCount(list.length);
    } catch {
      toast.error("Couldn't load replies.");
    }
  };

  const toggleReplies = () => {
    if (!open && replies === null) loadReplies();
    setOpen((v) => !v);
  };

  const submitReply = async () => {
    if (isBlank(draft) || posting) return;
    setPosting(true);
    try {
      await forumApi.addComment({ content: draft.trim(), postId, parentId: comment.id });
      setDraft("");
      setReplying(false);
      setOpen(true);
      await loadReplies();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't post your reply.");
    } finally {
      setPosting(false);
    }
  };

  const removeReply = async (id) => {
    if (!window.confirm("Delete this reply?")) return;
    try {
      await forumApi.deleteComment(id);
      setReplies((list) => list.filter((r) => r.id !== id));
      setReplyCount((n) => n - 1);
    } catch {
      toast.error("Couldn't delete the reply.");
    }
  };

  return (
    <li className="py-4">
      <CommentBody comment={comment} me={me} canDelete={comment.userId === me?.id} onDelete={() => onDelete(comment.id)}>
        <button type="button" onClick={() => setReplying((v) => !v)} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
          <Reply size={13} aria-hidden="true" />
          {replying ? "Cancel" : "Reply"}
        </button>
        {replyCount > 0 && (
          <button type="button" onClick={toggleReplies} aria-expanded={open} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
            <MessageCircle size={13} aria-hidden="true" />
            {open ? "Hide replies" : `Show ${replyCount} ${replyCount === 1 ? "reply" : "replies"}`}
          </button>
        )}
      </CommentBody>

      {(replying || (open && replies?.length > 0)) && (
        <div className="ml-11 mt-3 space-y-3 border-l-2 border-slate-100 pl-4">
          {open && replies?.map((reply) => (
            <CommentBody key={reply.id} comment={reply} me={me} small canDelete={reply.userId === me?.id} onDelete={() => removeReply(reply.id)} />
          ))}
          {replying && (
            <RichTextEditor
              value={draft}
              onChange={setDraft}
              autoFocus
              minHeight="4rem"
              label={`Reply to ${comment.author}`}
              placeholder={`Reply to ${comment.author}…`}
              footer={<SubmitButton onClick={submitReply} disabled={posting || isBlank(draft)}>{posting ? "Posting…" : "Reply"}</SubmitButton>}
            />
          )}
        </div>
      )}
    </li>
  );
}

function CommentBody({ comment, me, small = false, canDelete, onDelete, children }) {
  return (
    <div className="flex gap-3">
      <UserAvatar
        user={{ displayName: comment.author, photoURL: authorPhoto(comment.user?.photoURL, comment.userId, me) }}
        profileId={comment.userId ?? comment.user?.id}
        className={`${small ? "h-6 w-6 text-[10px]" : "h-8 w-8 text-xs"} rounded-full`}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-slate-900"><UserLink userId={comment.userId ?? comment.user?.id}>{comment.author}</UserLink></p>
        <p className="text-[11px] text-slate-500">{shortDate(comment.createdAt)}</p>
        <div className="quill-content mt-1.5 break-words text-sm leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: comment.content }} />
        <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
          {children}
          {canDelete && (
            <button type="button" onClick={onDelete} className="inline-flex items-center gap-1 hover:text-rose-600 cursor-pointer">
              <Trash2 size={13} aria-hidden="true" />
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SubmitButton({ onClick, disabled, children }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="rounded-md bg-[var(--color-secondary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
      {children}
    </button>
  );
}
