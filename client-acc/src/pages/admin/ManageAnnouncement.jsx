import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { ExternalLink, Loader2, Megaphone, Paperclip, Pencil, Plus, Trash2 } from "lucide-react";
import { getFilePath } from "../../lib/getFilePath";
import UserLink from "../../components/profile/UserLink";
import { Modal, PageHeader, Pager, Skeleton, cardClass, dangerButton, headClass, iconButton, inputClass, labelClass, outlineButton, primaryButton } from "./careers/components/ui";

const API = `${import.meta.env.VITE_API_URL}/v1/announcements`;
const LIMIT = 10;
const TYPES = ["GENERAL", "ACADEMICS", "FEST", "PLACEMENTS", "RESEARCH", "CAREER"];
const EMPTY = { title: "", description: "", type: "GENERAL", filePath: "" };

const typeLabel = (t) => (t || "GENERAL").charAt(0) + (t || "GENERAL").slice(1).toLowerCase();
const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// Announcements: a paged list with post / edit / delete. Attachments upload to storage first.
export default function ManageAnnouncement() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, item = edit
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(API, { params: { page, limit: LIMIT }, withCredentials: true });
      setItems(data?.data ?? []);
      setHasMore((data?.data ?? []).length === LIMIT);
    } catch {
      toast.error("Couldn't load announcements.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const remove = async () => {
    const target = deleting;
    setDeleting(null);
    try {
      await axios.delete(`${API}/${target.id}`, { withCredentials: true });
      toast.success("Announcement deleted.");
      load();
    } catch {
      toast.error("Couldn't delete the announcement.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Announcements" subtitle="Post updates, circulars and official notices to students.">
        <button type="button" onClick={() => setEditing({})} className={primaryButton}><Plus size={15} aria-hidden="true" /> New announcement</button>
      </PageHeader>

      {loading && items.length === 0 ? (
        <Skeleton rows={6} />
      ) : items.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <Megaphone size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No announcements yet.</p>
          <p className="mt-1 text-xs text-slate-500">Post the first notice for students.</p>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className={`hidden grid-cols-[minmax(0,2.5fr)_7rem_minmax(0,1fr)_7rem_5rem] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 md:grid ${headClass}`}>
            <span>Announcement</span><span>Type</span><span>Posted by</span><span>Date</span><span className="text-right">Actions</span>
          </div>
          <ul className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {items.map((item) => (
              <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 md:grid-cols-[minmax(0,2.5fr)_7rem_minmax(0,1fr)_7rem_5rem]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                  <p className="truncate text-xs text-slate-500">{item.description}</p>
                  {item.fileURL && item.filePath && (
                    <a href={item.fileURL} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-secondary)] hover:underline">
                      <Paperclip size={12} aria-hidden="true" /> Attachment <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  )}
                </div>
                <div className="order-last col-span-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 md:order-none md:col-span-1">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{typeLabel(item.type)}</span>
                  <span className="md:hidden"><UserLink userId={item.uploadedBy?.id}>{item.uploadedBy?.displayName || "Admin"}</UserLink> · {shortDate(item.updatedAt)}</span>
                </div>
                <p className="hidden truncate text-[13px] text-slate-600 md:block"><UserLink userId={item.uploadedBy?.id}>{item.uploadedBy?.displayName || "Admin"}</UserLink></p>
                <p className="hidden text-xs text-slate-500 md:block">{shortDate(item.updatedAt)}</p>
                <div className="flex justify-end gap-0.5">
                  <button type="button" onClick={() => setEditing(item)} aria-label={`Edit ${item.title}`} title="Edit" className={iconButton}><Pencil size={15} aria-hidden="true" /></button>
                  <button type="button" onClick={() => setDeleting(item)} aria-label={`Delete ${item.title}`} title="Delete" className={`${iconButton} hover:bg-rose-50 hover:text-rose-600`}><Trash2 size={15} aria-hidden="true" /></button>
                </div>
              </li>
            ))}
          </ul>
          <Pager page={page} setPage={setPage} hasMore={hasMore} loading={loading} />
        </div>
      )}

      {editing && <AnnouncementDialog item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}

      {deleting && (
        <Modal
          title="Delete this announcement?"
          onClose={() => setDeleting(null)}
          footer={<>
            <button type="button" onClick={() => setDeleting(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={remove} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> Delete</button>
          </>}
        >
          <p className="text-sm text-slate-600">"<span className="font-medium text-slate-900">{deleting.title}</span>" will be removed for everyone. This can't be undone.</p>
        </Modal>
      )}
    </div>
  );
}

function AnnouncementDialog({ item, onClose, onSaved }) {
  const editing = Boolean(item.id);
  const [form, setForm] = useState(editing
    ? { title: item.title, description: item.description, type: item.type || "GENERAL", filePath: item.filePath || "" }
    : EMPTY);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let filePath = form.filePath;
      if (file) {
        const upload = await getFilePath({ file, folder: "announcements" });
        if (!upload?.filePath) throw new Error("upload failed");
        filePath = upload.filePath;
      }
      const payload = { title: form.title, description: form.description, type: form.type, filePath };
      if (editing) await axios.patch(`${API}/${item.id}`, payload, { withCredentials: true });
      else await axios.post(API, payload, { withCredentials: true });
      toast.success(editing ? "Announcement updated." : "Announcement posted.");
      onSaved();
    } catch {
      toast.error(editing ? "Couldn't update the announcement." : "Couldn't post the announcement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? "Edit announcement" : "New announcement"}
      onClose={saving ? () => {} : onClose}
      footer={<>
        <button type="button" onClick={onClose} disabled={saving} className={outlineButton}>Cancel</button>
        <button type="submit" form="announcement-form" disabled={saving} className={primaryButton}>
          {saving && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
          {saving ? "Saving…" : editing ? "Save changes" : "Post"}
        </button>
      </>}
    >
      <form id="announcement-form" onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="ann-title" className={labelClass}>Title</label>
          <input id="ann-title" required value={form.title} onChange={set("title")} placeholder="e.g. End-semester exam schedule released" className={inputClass} />
        </div>
        <div>
          <label htmlFor="ann-desc" className={labelClass}>Details</label>
          <textarea id="ann-desc" required rows={5} value={form.description} onChange={set("description")} placeholder="What students need to know…" className={`${inputClass} resize-y`} />
        </div>
        <div>
          <label htmlFor="ann-type" className={labelClass}>Type</label>
          <select id="ann-type" value={form.type} onChange={set("type")} className={`${inputClass} cursor-pointer`}>
            {TYPES.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ann-file" className={labelClass}>Attachment <span className="font-normal text-slate-400">(optional)</span></label>
          <input
            id="ann-file"
            type="file"
            onChange={(e) => setFile(e.target.files[0] ?? null)}
            className="w-full text-xs text-slate-500 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-50"
          />
          {editing && !file && form.filePath && <p className="mt-1 truncate text-xs text-slate-400">Current file: {form.filePath.split("/").pop()}</p>}
        </div>
      </form>
    </Modal>
  );
}
