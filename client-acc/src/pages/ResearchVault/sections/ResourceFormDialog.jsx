import { useState } from "react";
import { CircleCheck, Paperclip, X } from "lucide-react";
import toast from "react-hot-toast";
import { researchVaultApi } from "../../../api/researchVaultApi";
import { getFilePath } from "../../../lib/getFilePath";
import AreaPicker from "../components/AreaPicker";
import { Dialog } from "../components/Dialog";
import { HINT, INPUT, LABEL, PRIMARY, SECONDARY } from "../components/ui";
import { RESOURCE_CATEGORIES, areaIdsOf, errorMessage } from "../researchVault";

const Required = () => <span className="text-rose-500">*</span>;

const formatOf = (file) => {
  const ext = file.name?.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "pdf";
  if (ext === "doc" || ext === "docx") return "docx";
  if (ext === "ppt" || ext === "pptx") return "pptx";
  return "file";
};

// Submit a new resource (link and/or uploaded file) or edit a pending one. New submissions go
// to admins for review.
export default function ResourceFormDialog({ mode = "submit", resource, areas, onClose, onDone }) {
  const editing = mode === "edit";
  const [form, setForm] = useState(() => ({
    title: resource?.title ?? "",
    description: resource?.description ?? "",
    url: resource?.url ?? "",
    category: resource?.resourceType ?? "GUIDE",
    researchAreaIds: resource ? areaIdsOf(resource, areas) : [],
    customArea: resource?.customArea?.name ?? "",
    consent: false,
  }));
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null); // { warnings } after a successful submit
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const url = form.url.trim();

  const upload = async () => {
    const toastId = toast.loading("Uploading file…");
    try {
      const result = await getFilePath({ file, folder: "resources" });
      if (!result?.filePath) throw new Error("no path");
      return { filePath: result.filePath, fileSize: file.size, mimeType: file.type, format: formatOf(file) };
    } catch {
      toast.error("The file couldn't be uploaded.");
      return null;
    } finally {
      toast.dismiss(toastId);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!editing && !url && !file) {
      toast.error("Add a link or upload a file.");
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await researchVaultApi.updateMyResource(resource.id, {
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          url,
          category: form.category,
          researchAreaIds: form.researchAreaIds,
          customArea: form.customArea.trim(),
        });
        toast.success("Submission updated.");
        onDone();
        return;
      }
      const uploaded = file ? await upload() : null;
      if (file && !uploaded && !url) return;
      const response = await researchVaultApi.submitResource({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        url: url || undefined,
        ...(uploaded ?? {}),
        sourceType: uploaded ? "FILE" : "LINK",
        category: form.category,
        researchAreaIds: form.researchAreaIds,
        customArea: form.customArea.trim() || undefined,
        consent_confirmed: form.consent,
      });
      setDone({ warnings: response.data?.warnings ?? [] });
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, editing ? "Could not update the submission." : "Submission failed. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Dialog title="Resource sent for review" onClose={onClose}>
        <div className="flex flex-col items-center py-4 text-center">
          <CircleCheck size={40} className="text-emerald-500" aria-hidden="true" />
          <p className="mt-3 text-[13px] leading-relaxed text-slate-600">An admin will review it. You can follow its status under "My submissions".</p>
          {done.warnings.length > 0 && (
            <ul className="mt-4 w-full space-y-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-800">
              {done.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          )}
          <button type="button" onClick={onClose} className={`${PRIMARY} mt-5`}>Done</button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      wide
      title={editing ? "Edit submission" : "Submit a resource"}
      subtitle={editing ? "You can change it until an admin reviews it." : "Resources are reviewed before they're published. Add a link, a file, or both."}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="res-title" className={LABEL}>Title <Required /></label>
          <input id="res-title" required maxLength={200} value={form.title} onChange={set("title")} placeholder="e.g. SOP writing guide for PhD applications" className={INPUT} />
        </div>
        <div>
          <label htmlFor="res-desc" className={LABEL}>Description <span className={HINT}>(optional)</span></label>
          <textarea id="res-desc" rows={3} maxLength={1000} value={form.description} onChange={set("description")} placeholder="What does it cover, and who is it for?" className={`${INPUT} resize-none`} />
        </div>
        <div>
          <label htmlFor="res-cat" className={LABEL}>Category <Required /></label>
          <select id="res-cat" required value={form.category} onChange={set("category")} className={`${INPUT} cursor-pointer`}>
            {RESOURCE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.long}</option>)}
          </select>
        </div>
        <AreaPicker
          areas={areas}
          selected={form.researchAreaIds}
          onChange={(ids) => setForm((f) => ({ ...f, researchAreaIds: ids }))}
          custom={form.customArea}
          onCustomChange={(value) => setForm((f) => ({ ...f, customArea: value }))}
        />

        <div className={editing ? "" : "grid gap-4 sm:grid-cols-2"}>
          <div>
            <label htmlFor="res-url" className={LABEL}>Link {!editing && file && <span className={HINT}>(optional)</span>}</label>
            <input id="res-url" type="url" maxLength={2048} value={form.url} onChange={set("url")} placeholder="https://" className={INPUT} />
          </div>
          {!editing && (
            <div>
              <p className={LABEL}>File {url && <span className={HINT}>(optional)</span>}</p>
              {file ? (
                <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-700">
                  <Paperclip size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <span className="shrink-0 text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB</span>
                  <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"><X size={14} aria-hidden="true" /></button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-600 hover:border-slate-400 hover:bg-slate-50">
                  <Paperclip size={14} aria-hidden="true" /> Choose a file
                  <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} className="sr-only" />
                </label>
              )}
              <p className="mt-1 text-xs text-slate-400">PDF, Word or PowerPoint.</p>
            </div>
          )}
        </div>

        {!editing && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
            <input type="checkbox" required checked={form.consent} onChange={(e) => setForm((f) => ({ ...f, consent: e.target.checked }))} className="mt-0.5 accent-[var(--color-secondary)]" />
            <span className="text-xs leading-relaxed text-slate-600">I own this content or have permission to share it, and I've removed personal details such as names, roll numbers and contact information.</span>
          </label>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} disabled={busy} className={SECONDARY}>Cancel</button>
          <button type="submit" disabled={busy || (!editing && (!form.consent || (!url && !file)))} className={PRIMARY}>
            {busy ? (editing ? "Saving…" : "Sending…") : editing ? "Save changes" : "Send for review"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
