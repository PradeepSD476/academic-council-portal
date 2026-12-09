import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import UserLink from "../../components/profile/UserLink";
import { ChevronLeft, ChevronRight, FileText, Heart, Loader2, MessageSquare, Pencil, Plus, Trash2 } from "lucide-react";
import { deletePost, getAllPosts } from "../../lib/Post_Functions";
import { forumApi } from "../../api/forumApi";
import { getFilePath } from "../../lib/getFilePath";
import { Modal, PageHeader, Skeleton, cardClass, dangerButton, headClass, iconButton, labelClass, outlineButton, primaryButton } from "./careers/components/ui";

const PAGE_SIZE = 10;
const MAX_RESUME = 5 * 1024 * 1024;

const stripHtml = (value = "") => value.replace(/<[^>]*>/g, "").trim();
const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const pretty = (s = "") => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

const STATUS_TONES = {
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  DRAFT: "bg-amber-50 text-amber-700",
};

// Interview / career experiences: a paged list with edit, delete and the attached resume.
export default function ManagePost() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [resumeFor, setResumeFor] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind: "post" | "resume", post }

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getAllPosts(page, PAGE_SIZE).then((response) => {
      if (!alive) return;
      setPosts(Array.isArray(response?.data) ? response.data : []);
      setTotalPages(response?.pagination?.totalPages || 1);
      setTotal(response?.pagination?.total || 0);
      setLoading(false);
    });
    return () => { alive = false; };
  }, [page]);

  const openEditor = (postId) => navigate("/admin/editor", { state: { postId } });
  const patch = (id, changes) => setPosts((list) => list.map((p) => (p.id === id ? { ...p, ...changes } : p)));

  const confirmAction = async () => {
    const { kind, post } = confirm;
    setConfirm(null);
    if (kind === "post") {
      const response = await deletePost(post.id);
      if (response?.success) {
        setPosts((list) => list.filter((p) => p.id !== post.id));
        setTotal((n) => Math.max(0, n - 1));
      }
      return;
    }
    try {
      await forumApi.deleteResume(post.id);
      patch(post.id, { resumeUrl: null });
      toast.success("Resume removed.");
    } catch {
      toast.error("Couldn't remove the resume.");
    }
  };

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="space-y-6">
      <PageHeader title="Experiences" subtitle="Edit, draft and moderate interview and career experiences shared by students.">
        <button type="button" onClick={() => openEditor(-1)} className={primaryButton}><Plus size={15} aria-hidden="true" /> New post</button>
      </PageHeader>

      {loading && posts.length === 0 ? (
        <Skeleton rows={6} />
      ) : posts.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <FileText size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No posts yet.</p>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className={`hidden grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_6.5rem_12rem_6rem_5rem] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 lg:grid ${headClass}`}>
            <span>Post</span><span>Author</span><span>Status</span><span>Resume</span><span>Engagement</span><span className="text-right">Actions</span>
          </div>
          <ul className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {posts.map((post) => {
              const status = post.status || "DRAFT";
              return (
                <li key={post.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-3 lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_6.5rem_12rem_6rem_5rem]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{post.title}</p>
                    <p className="truncate text-xs text-slate-500">
                      {pretty(post.experienceType || "INTERVIEW")} · {shortDate(post.updatedAt)}{stripHtml(post.description) ? ` · ${stripHtml(post.description)}` : ""}
                    </p>
                  </div>
                  <p className="hidden truncate text-[13px] text-slate-600 lg:block"><UserLink userId={post.uploadedBy?.id ?? post.uploadedById}>{post.uploadedBy?.displayName || "Anonymous"}</UserLink></p>
                  <div className="order-last col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 lg:order-none lg:col-span-1">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_TONES[status] || "bg-rose-50 text-rose-700"}`}>{pretty(status)}</span>
                    <UserLink userId={post.uploadedBy?.id ?? post.uploadedById} className="lg:hidden">{post.uploadedBy?.displayName || "Anonymous"}</UserLink>
                    <span className="lg:hidden"><ResumeCell post={post} onEdit={() => setResumeFor(post)} onRemove={() => setConfirm({ kind: "resume", post })} /></span>
                  </div>
                  <div className="hidden lg:block"><ResumeCell post={post} onEdit={() => setResumeFor(post)} onRemove={() => setConfirm({ kind: "resume", post })} /></div>
                  <p className="hidden items-center gap-2.5 text-xs text-slate-500 lg:flex">
                    <span className="inline-flex items-center gap-1" title="Likes"><Heart size={12} aria-hidden="true" />{post._count?.likes || 0}</span>
                    <span className="inline-flex items-center gap-1" title="Comments"><MessageSquare size={12} aria-hidden="true" />{post._count?.comments || 0}</span>
                  </p>
                  <div className="flex justify-end gap-0.5">
                    <button type="button" onClick={() => openEditor(post.id)} aria-label={`Edit ${post.title}`} title="Edit" className={iconButton}><Pencil size={15} aria-hidden="true" /></button>
                    <button type="button" onClick={() => setConfirm({ kind: "post", post })} aria-label={`Delete ${post.title}`} title="Delete" className={`${iconButton} hover:bg-rose-50 hover:text-rose-600`}><Trash2 size={15} aria-hidden="true" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">
            <span>{from}–{to} of {total}</span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1 || loading} aria-label="Previous page" className={iconButton}><ChevronLeft size={15} aria-hidden="true" /></button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={`h-8 min-w-8 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${n === page ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  {n}
                </button>
              ))}
              <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages || loading} aria-label="Next page" className={iconButton}><ChevronRight size={15} aria-hidden="true" /></button>
            </div>
          </div>
        </div>
      )}

      {resumeFor && <ResumeDialog post={resumeFor} onClose={() => setResumeFor(null)} onSaved={(filePath) => { patch(resumeFor.id, { resumeUrl: filePath }); setResumeFor(null); }} />}

      {confirm && (
        <Modal
          title={confirm.kind === "post" ? "Delete this post?" : "Remove the resume?"}
          onClose={() => setConfirm(null)}
          footer={<>
            <button type="button" onClick={() => setConfirm(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={confirmAction} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> {confirm.kind === "post" ? "Delete" : "Remove"}</button>
          </>}
        >
          <p className="text-sm text-slate-600">
            {confirm.kind === "post"
              ? <>"<span className="font-medium text-slate-900">{confirm.post.title}</span>" and its comments will be removed. This can't be undone.</>
              : <>The resume attached to "<span className="font-medium text-slate-900">{confirm.post.title}</span>" will be removed.</>}
          </p>
        </Modal>
      )}
    </div>
  );
}

function ResumeCell({ post, onEdit, onRemove }) {
  const link = "whitespace-nowrap text-xs font-medium hover:underline cursor-pointer";
  if (!post.resumeUrl) return <button type="button" onClick={onEdit} className={`${link} text-[var(--color-secondary)]`}>Add resume</button>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="text-xs text-emerald-700">Attached</span>
      <button type="button" onClick={onEdit} className={`${link} text-slate-600`}>Replace</button>
      <button type="button" onClick={onRemove} className={`${link} text-rose-600`}>Remove</button>
    </span>
  );
}

function ResumeDialog({ post, onClose, onSaved }) {
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!file) return toast.error("Choose a PDF file.");
    if (file.type !== "application/pdf") return toast.error("The resume must be a PDF.");
    if (file.size > MAX_RESUME) return toast.error("The PDF must be under 5 MB.");
    setSaving(true);
    try {
      const upload = await getFilePath({ file, folder: "resumes" });
      if (!upload?.filePath) {
        toast.error("Couldn't upload the file.");
        return;
      }
      await forumApi.addOrUpdateResume(post.id, upload.filePath);
      toast.success("Resume saved.");
      onSaved(upload.filePath);
    } catch {
      toast.error("Couldn't save the resume.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={post.resumeUrl ? "Replace resume" : "Add resume"}
      onClose={saving ? () => {} : onClose}
      footer={<>
        <button type="button" onClick={onClose} disabled={saving} className={outlineButton}>Cancel</button>
        <button type="button" onClick={save} disabled={saving} className={primaryButton}>
          {saving && <Loader2 size={14} className="animate-spin" aria-hidden="true" />} {saving ? "Uploading…" : "Save"}
        </button>
      </>}
    >
      <p className="mb-4 text-sm text-slate-600">For "<span className="font-medium text-slate-900">{post.title}</span>"</p>
      <label htmlFor="resume-file" className={labelClass}>PDF, up to 5 MB</label>
      <input
        id="resume-file"
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => setFile(e.target.files[0] || null)}
        className="w-full text-xs text-slate-500 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-50"
      />
    </Modal>
  );
}
