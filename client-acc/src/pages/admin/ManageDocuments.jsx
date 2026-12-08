import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, ExternalLink, FileText, Link2, Loader2, Paperclip, Pencil, Pin, Plus, Search, Trash2 } from "lucide-react";
import { getFilePath } from "../../lib/getFilePath";
import { documentsApi } from "../../api/documentsApi";
import { BRANCHES, DOCUMENT_CATEGORIES, PROGRAMS, audienceLabel, categoryLabel } from "../../config/academics";
import { Modal, PageHeader, Pager, Skeleton, cardClass, dangerButton, headClass, iconButton, inputClass, labelClass, outlineButton, primaryButton } from "./careers/components/ui";

const LIMIT = 20;
const EMPTY = {
  title: "",
  description: "",
  category: "CURRICULUM",
  source: "file", // "file" | "link"
  filePath: "",
  externalUrl: "",
  program: "",
  branches: [],
  admissionYear: "",
  isPinned: false,
};
const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const errorMessage = (err, fallback) => err?.response?.data?.message || fallback;

// Important Documents admin: add, edit and delete curricula, calendars, holiday lists, timetables and formats.
export default function ManageDocuments() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // null = closed, {} = new, item = edit
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentsApi.list({ page, limit: LIMIT, category: category || undefined, q: query || undefined });
      setItems(res?.data ?? []);
      setTotal(res?.pagination?.total ?? 0);
    } catch {
      toast.error("Couldn't load documents.");
    } finally {
      setLoading(false);
    }
  }, [page, category, query]);

  useEffect(() => { load(); }, [load]);

  const remove = async () => {
    const target = deleting;
    setDeleting(null);
    try {
      await documentsApi.remove(target.id);
      toast.success("Document deleted.");
      load();
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't delete the document."));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Documents" subtitle="Curricula, academic calendars, holiday lists, timetables and application formats for students.">
        <button type="button" onClick={() => setEditing({})} className={primaryButton}><Plus size={15} aria-hidden="true" /> New document</button>
      </PageHeader>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1 sm:max-w-md">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title" aria-label="Search documents" className={`${inputClass} pl-9`} />
        </div>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Category" className={`${inputClass} cursor-pointer sm:w-56`}>
          <option value="">All categories</option>
          {DOCUMENT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>

      {loading && items.length === 0 ? (
        <Skeleton rows={6} />
      ) : items.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <FileText size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">{query || category ? "No documents match." : "No documents yet."}</p>
          <p className="mt-1 text-xs text-slate-500">{query || category ? "Try another search or category." : "Add the first curriculum, calendar or format."}</p>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className={`hidden grid-cols-[minmax(0,2.5fr)_9rem_minmax(0,1.2fr)_7rem_5rem] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 md:grid ${headClass}`}>
            <span>Document</span><span>Category</span><span>For</span><span>Updated</span><span className="text-right">Actions</span>
          </div>
          <ul className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {items.map((item) => {
              const href = item.fileURL || item.externalUrl;
              return (
                <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3 md:grid-cols-[minmax(0,2.5fr)_9rem_minmax(0,1.2fr)_7rem_5rem]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {item.isPinned && <Pin size={13} className="shrink-0 text-amber-500" aria-label="Pinned" />}
                      <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                    </div>
                    {item.description && <p className="truncate text-xs text-slate-500">{item.description}</p>}
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-secondary)] hover:underline">
                        {item.fileURL ? <Paperclip size={12} aria-hidden="true" /> : <Link2 size={12} aria-hidden="true" />}
                        {item.fileURL ? "File" : "Link"} <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="order-last col-span-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 md:order-none md:col-span-1">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{categoryLabel(item.category)}</span>
                    <span className="md:hidden">{audienceLabel(item)} · {shortDate(item.updatedAt)}</span>
                  </div>
                  <p className="hidden truncate text-[13px] text-slate-600 md:block">{audienceLabel(item)}</p>
                  <p className="hidden text-xs text-slate-500 md:block">{shortDate(item.updatedAt)}</p>
                  <div className="flex justify-end gap-0.5">
                    <button type="button" onClick={() => setEditing(item)} aria-label={`Edit ${item.title}`} title="Edit" className={iconButton}><Pencil size={15} aria-hidden="true" /></button>
                    <button type="button" onClick={() => setDeleting(item)} aria-label={`Delete ${item.title}`} title="Delete" className={`${iconButton} hover:bg-rose-50 hover:text-rose-600`}><Trash2 size={15} aria-hidden="true" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pager page={page} setPage={setPage} hasMore={page * LIMIT < total} loading={loading} />
        </div>
      )}

      {editing && <DocumentDialog item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}

      {deleting && (
        <Modal
          title="Delete this document?"
          onClose={() => setDeleting(null)}
          footer={<>
            <button type="button" onClick={() => setDeleting(null)} className={outlineButton}>Cancel</button>
            <button type="button" onClick={remove} className={dangerButton}><Trash2 size={14} aria-hidden="true" /> Delete</button>
          </>}
        >
          <p className="text-sm text-slate-600">"<span className="font-medium text-slate-900">{deleting.title}</span>" and its file will be removed for everyone. This can't be undone.</p>
        </Modal>
      )}
    </div>
  );
}

function DocumentDialog({ item, onClose, onSaved }) {
  const editing = Boolean(item.id);
  const [form, setForm] = useState(editing
    ? {
        title: item.title,
        description: item.description || "",
        category: item.category,
        source: item.externalUrl ? "link" : "file",
        filePath: item.filePath || "",
        externalUrl: item.externalUrl || "",
        program: item.program || "",
        branches: item.branches || [],
        admissionYear: item.admissionYear ? String(item.admissionYear) : "",
        isPinned: Boolean(item.isPinned),
      }
    : EMPTY);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  const toggleBranch = (b) =>
    setForm({ ...form, branches: form.branches.includes(b) ? form.branches.filter((x) => x !== b) : [...form.branches, b] });

  const submit = async (e) => {
    e.preventDefault();
    if (form.source === "file" && !file && !form.filePath) {
      toast.error("Choose a file to upload.");
      return;
    }
    setSaving(true);
    try {
      let filePath = form.filePath;
      if (form.source === "file" && file) {
        const upload = await getFilePath({ file, folder: "documents" });
        if (!upload?.filePath) throw new Error("upload failed");
        filePath = upload.filePath;
      }
      const payload = {
        title: form.title,
        description: form.description,
        category: form.category,
        filePath: form.source === "file" ? filePath : "",
        externalUrl: form.source === "link" ? form.externalUrl : "",
        program: form.program,
        branches: form.branches,
        admissionYear: form.admissionYear,
        isPinned: form.isPinned,
      };
      if (editing) await documentsApi.update(item.id, payload);
      else await documentsApi.create(payload);
      toast.success(editing ? "Document updated." : "Document added.");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err, editing ? "Couldn't update the document." : "Couldn't add the document."));
    } finally {
      setSaving(false);
    }
  };

  const sourceTab = (value, label) => (
    <button
      type="button"
      role="radio"
      aria-checked={form.source === value}
      onClick={() => setForm({ ...form, source: value })}
      className={`rounded py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${form.source === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
    >
      {label}
    </button>
  );

  return (
    <Modal
      title={editing ? "Edit document" : "New document"}
      onClose={saving ? () => {} : onClose}
      footer={<>
        <button type="button" onClick={onClose} disabled={saving} className={outlineButton}>Cancel</button>
        <button type="submit" form="document-form" disabled={saving} className={primaryButton}>
          {saving && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
          {saving ? "Saving…" : editing ? "Save changes" : "Add document"}
        </button>
      </>}
    >
      <form id="document-form" onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="doc-title" className={labelClass}>Title</label>
          <input id="doc-title" required maxLength={200} value={form.title} onChange={set("title")} placeholder="e.g. B.Tech CSE curriculum (2024 onwards)" className={inputClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="doc-category" className={labelClass}>Category</label>
            <select id="doc-category" value={form.category} onChange={set("category")} className={`${inputClass} cursor-pointer`}>
              {DOCUMENT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} className="h-4 w-4 accent-[var(--color-secondary)]" />
            Pin to the top
          </label>
        </div>
        <div>
          <label htmlFor="doc-desc" className={labelClass}>Description <span className="font-normal text-slate-400">(optional)</span></label>
          <textarea id="doc-desc" rows={3} maxLength={2000} value={form.description} onChange={set("description")} placeholder="What this document covers, which semester or session…" className={`${inputClass} resize-y`} />
        </div>

        <div>
          <p className={labelClass}>Document</p>
          <div role="radiogroup" aria-label="Document source" className="mb-2 grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1">
            {sourceTab("file", "Upload a file")}
            {sourceTab("link", "Link to a page")}
          </div>
          {form.source === "file" ? (
            <>
              <input
                type="file"
                aria-label="File"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.md,.jpg,.jpeg,.png,.webp,.zip"
                onChange={(e) => setFile(e.target.files[0] ?? null)}
                className="w-full text-xs text-slate-500 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-50"
              />
              {!file && form.filePath && <p className="mt-1 truncate text-xs text-slate-400">Current file: {form.filePath.split("/").pop()}</p>}
            </>
          ) : (
            <input type="url" required value={form.externalUrl} onChange={set("externalUrl")} placeholder="https://www.iitp.ac.in/…" aria-label="Link" className={inputClass} />
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-3">
          <p className="text-[13px] font-medium text-slate-700">Who it's for <span className="font-normal text-slate-400">(optional, used for filters; everyone can still see it)</span></p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="doc-program" className={labelClass}>Programme</label>
              <select id="doc-program" value={form.program} onChange={set("program")} className={`${inputClass} cursor-pointer`}>
                <option value="">All programmes</option>
                {PROGRAMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="doc-batch" className={labelClass}>Batch (admission year)</label>
              <input id="doc-batch" type="number" min="2000" max="2100" value={form.admissionYear} onChange={set("admissionYear")} placeholder="All batches" className={inputClass} />
            </div>
          </div>
          <p className={`${labelClass} mt-3`}>Branches</p>
          <div className="flex flex-wrap gap-1.5">
            {BRANCHES.map((b) => {
              const on = form.branches.includes(b);
              return (
                <button
                  key={b}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleBranch(b)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
                >
                  {on && <Check size={12} aria-hidden="true" />}{b}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-slate-400">{form.branches.length ? `${form.branches.length} selected` : "None selected means all branches."}</p>
        </div>
      </form>
    </Modal>
  );
}
