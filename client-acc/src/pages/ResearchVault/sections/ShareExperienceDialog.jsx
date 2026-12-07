import { useState } from "react";
import toast from "react-hot-toast";
import { researchVaultApi } from "../../../api/researchVaultApi";
import { Dialog } from "../components/Dialog";
import AreaPicker from "../components/AreaPicker";
import { HINT, INPUT, LABEL, PRIMARY, SECONDARY } from "../components/ui";
import { EXPERIENCE_TYPES, errorMessage } from "../researchVault";

const EMPTY = {
  title: "", labName: "", facultyId: "", department: "", duration: "",
  prerequisites: "", summary: "", description: "", keyLearnings: "",
  outcome: "", experienceType: "OTHER", researchAreaIds: [],
  guideMode: "internal", externalGuideName: "", externalGuideAffiliation: "",
};

const Required = () => <span className="text-rose-500">*</span>;

// The "Share a research experience" form. Submissions are reviewed before they're published.
export default function ShareExperienceDialog({ areas, facultyOptions, onClose, onSubmitted }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const external = form.guideMode === "external";

  const submit = async (event) => {
    event.preventDefault();
    if (external && !form.externalGuideName.trim()) {
      toast.error("Enter the external guide's name, or pick a faculty member instead.");
      return;
    }
    setBusy(true);
    try {
      await researchVaultApi.submitExperience({
        ...form,
        facultyId: external ? null : form.facultyId || null,
        externalGuideName: external ? form.externalGuideName : null,
        externalGuideAffiliation: external ? form.externalGuideAffiliation : null,
        department: form.department.trim() || null,
      });
      toast.success("Experience sent for review.");
      onSubmitted();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog wide title="Share a research experience" subtitle="It's reviewed before it's published. The summary shows in the list; the full story opens on its own page." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="exp-title" className={LABEL}>Title <Required /></label>
          <input id="exp-title" required maxLength={200} value={form.title} onChange={set("title")} placeholder="e.g. My summer internship in the robotics lab" className={INPUT} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-lab" className={LABEL}>Lab or group <Required /></label>
            <input id="exp-lab" required maxLength={120} value={form.labName} onChange={set("labName")} placeholder="Where you worked" className={INPUT} />
          </div>
          <div>
            <label htmlFor="exp-type" className={LABEL}>Type <Required /></label>
            <select id="exp-type" required value={form.experienceType} onChange={set("experienceType")} className={`${INPUT} cursor-pointer`}>
              {EXPERIENCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>

        <fieldset className="space-y-3 rounded-lg border border-slate-200 p-3">
          <legend className="px-1 text-[13px] font-medium text-slate-700">Guide</legend>
          <div className="inline-flex rounded-md bg-slate-100 p-0.5" role="group" aria-label="Guide type">
            {[{ value: "internal", label: "IIT Patna faculty" }, { value: "external", label: "External guide" }].map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={form.guideMode === m.value}
                onClick={() => setForm((f) => ({ ...f, guideMode: m.value }))}
                className={`rounded px-3 py-1 text-xs font-medium cursor-pointer ${form.guideMode === m.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          {external ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="exp-ext-name" className={LABEL}>Guide's name <Required /></label>
                <input id="exp-ext-name" maxLength={160} value={form.externalGuideName} onChange={set("externalGuideName")} placeholder="e.g. Dr. A. Sharma" className={INPUT} />
              </div>
              <div>
                <label htmlFor="exp-ext-affil" className={LABEL}>Affiliation</label>
                <input id="exp-ext-affil" maxLength={160} value={form.externalGuideAffiliation} onChange={set("externalGuideAffiliation")} placeholder="e.g. IISc Bangalore" className={INPUT} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="exp-dept-ext" className={LABEL}>Department</label>
                <input id="exp-dept-ext" maxLength={120} value={form.department} onChange={set("department")} placeholder="At the host institute" className={INPUT} />
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="exp-faculty" className={LABEL}>Faculty member <span className={HINT}>(optional)</span></label>
                <select
                  id="exp-faculty"
                  value={form.facultyId}
                  onChange={(e) => {
                    const chosen = facultyOptions.find((f) => String(f.id) === e.target.value);
                    setForm((f) => ({ ...f, facultyId: e.target.value, department: chosen?.department || f.department }));
                  }}
                  className={`${INPUT} cursor-pointer`}
                >
                  <option value="">No formal guide</option>
                  {facultyOptions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="exp-dept" className={LABEL}>Department</label>
                <input id="exp-dept" maxLength={120} value={form.department} onChange={set("department")} placeholder={form.facultyId ? "Filled from the faculty member" : "e.g. Physics"} className={INPUT} />
              </div>
            </div>
          )}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-duration" className={LABEL}>Duration <Required /></label>
            <input id="exp-duration" required maxLength={80} value={form.duration} onChange={set("duration")} placeholder="e.g. 8 weeks, summer 2026" className={INPUT} />
          </div>
          <div>
            <label htmlFor="exp-prereq" className={LABEL}>Prerequisites <span className={HINT}>(optional)</span></label>
            <input id="exp-prereq" maxLength={300} value={form.prerequisites} onChange={set("prerequisites")} placeholder="Skills or courses that helped" className={INPUT} />
          </div>
        </div>
        <div>
          <label htmlFor="exp-summary" className={LABEL}>Summary <Required /> <span className={HINT}>(one or two lines for the list)</span></label>
          <textarea id="exp-summary" required rows={2} maxLength={300} value={form.summary} onChange={set("summary")} placeholder="What made it worth doing?" className={`${INPUT} resize-none`} />
        </div>
        <div>
          <label htmlFor="exp-body" className={LABEL}>Your experience <Required /></label>
          <textarea id="exp-body" required rows={8} maxLength={20000} value={form.description} onChange={set("description")} placeholder="What did you work on, how did you get the position, and what should others know?" className={`${INPUT} resize-y`} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-learnings" className={LABEL}>Key learnings <span className={HINT}>(optional)</span></label>
            <textarea id="exp-learnings" rows={3} maxLength={2000} value={form.keyLearnings} onChange={set("keyLearnings")} className={`${INPUT} resize-none`} />
          </div>
          <div>
            <label htmlFor="exp-outcome" className={LABEL}>Outcome <span className={HINT}>(optional)</span></label>
            <textarea id="exp-outcome" rows={3} maxLength={2000} value={form.outcome} onChange={set("outcome")} placeholder="Paper, PPO, recommendation…" className={`${INPUT} resize-none`} />
          </div>
        </div>
        <AreaPicker areas={areas} selected={form.researchAreaIds} onChange={(ids) => setForm((f) => ({ ...f, researchAreaIds: ids }))} />

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" disabled={busy} className={PRIMARY}>{busy ? "Sending…" : "Send for review"}</button>
        </div>
      </form>
    </Dialog>
  );
}
