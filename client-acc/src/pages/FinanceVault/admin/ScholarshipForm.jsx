import { Link } from "react-router-dom";
import { ArrowLeft, Check, Landmark, Save } from "lucide-react";
import { PageHeader, cardClass, inputClass, outlineButton, primaryButton } from "../../admin/careers/components/ui";
import { BRANCHES, CATEGORIES, SOCIAL_CATEGORIES } from "../financeVault";

// The add / edit form for a Finance Vault opportunity, in four sections: what it is, details,
// who can apply, and links and dates. Visibility and Save sit in a bar at the bottom.
export default function ScholarshipForm({ formData, setFormData, onSubmit, loading, buttonText, backTo = "/admin/finance-vault" }) {
  const editing = buttonText !== "Add Opportunity";
  const set = (name) => (e) => setFormData({ ...formData, [name]: e.target.value });
  const toggleIn = (name, value) => {
    const list = Array.isArray(formData[name]) ? formData[name] : [];
    setFormData({ ...formData, [name]: list.includes(value) ? list.filter((x) => x !== value) : [...list, value] });
  };
  const allBranches = (formData.applicableBranch ?? []).length === 0 || formData.applicableBranch.includes("ALL");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader icon={Landmark} title={editing ? "Edit opportunity" : "Add opportunity"} subtitle="Students see these details on the Finance Vault page.">
        <Link to={backTo} className={outlineButton}><ArrowLeft size={14} aria-hidden="true" /> Back</Link>
      </PageHeader>

      <form onSubmit={onSubmit} className="space-y-5">
        <FormSection title="Basics">
          <Field label="Title" required htmlFor="fv-title">
            <input id="fv-title" required value={formData.title} onChange={set("title")} placeholder="e.g. Merit-cum-Means Scholarship" className={inputClass} />
          </Field>
          <Field label="Description" required htmlFor="fv-desc" hint="What it covers and anything students should know. Blank lines start new paragraphs.">
            <textarea id="fv-desc" rows={5} required value={formData.description} onChange={set("description")} placeholder="Coverage, highlights, selection process…" className={`${inputClass} resize-y`} />
          </Field>
        </FormSection>

        <FormSection title="Details">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Category" htmlFor="fv-cat">
              <select id="fv-cat" value={formData.category} onChange={set("category")} className={`${inputClass} cursor-pointer`}>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Provider" htmlFor="fv-provider">
              <input id="fv-provider" value={formData.provider} onChange={set("provider")} placeholder="e.g. Ministry of Education" className={inputClass} />
            </Field>
            <Field label="Benefit" htmlFor="fv-amount">
              <input id="fv-amount" value={formData.amount} onChange={set("amount")} placeholder="e.g. ₹50,000 a year, or 100% tuition" className={inputClass} />
            </Field>
            <Field label="Academic year" htmlFor="fv-year">
              <input id="fv-year" value={formData.academicYear} onChange={set("academicYear")} placeholder="e.g. 1st year, or all undergraduates" className={inputClass} />
            </Field>
          </div>
        </FormSection>

        <FormSection title="Who can apply">
          <Field label="Eligibility" htmlFor="fv-elig">
            <textarea id="fv-elig" rows={3} value={formData.eligibilityCriteria} onChange={set("eligibilityCriteria")} placeholder="e.g. CPI 6.5 or above, full-time student…" className={`${inputClass} resize-y`} />
          </Field>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Family income limit" htmlFor="fv-income">
              <input id="fv-income" value={formData.incomeEligibility} onChange={set("incomeEligibility")} placeholder="e.g. Up to ₹8 LPA" className={inputClass} />
            </Field>
            <Field label="Gender" htmlFor="fv-gender">
              <select id="fv-gender" value={formData.genderEligibility} onChange={set("genderEligibility")} className={`${inputClass} cursor-pointer`}>
                <option value="ALL">All students</option>
                <option value="MALE">Male students</option>
                <option value="FEMALE">Female students</option>
              </select>
            </Field>
            <Field label="States / domicile" htmlFor="fv-state" hint="Separate with commas.">
              <input
                id="fv-state"
                value={Array.isArray(formData.state) ? formData.state.join(", ") : formData.state || ""}
                onChange={(e) => setFormData({ ...formData, state: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                placeholder="e.g. Bihar, Uttar Pradesh"
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Branches" hint={allBranches ? "Open to all branches. Pick branches to restrict it." : undefined}>
            <div className="flex flex-wrap gap-1.5">
              {BRANCHES.map((b) => (
                <Toggle key={b} on={(formData.applicableBranch ?? []).includes(b)} onClick={() => {
                  const list = (formData.applicableBranch ?? []).filter((x) => x !== "ALL");
                  setFormData({ ...formData, applicableBranch: list.includes(b) ? list.filter((x) => x !== b) : [...list, b] });
                }}>{b}</Toggle>
              ))}
            </div>
          </Field>
          <Field label="Social categories" hint="Leave empty if it's open to every category.">
            <div className="flex flex-wrap gap-1.5">
              {SOCIAL_CATEGORIES.map((c) => (
                <Toggle key={c} on={(formData.subCategory ?? []).includes(c)} onClick={() => toggleIn("subCategory", c)}>{c}</Toggle>
              ))}
            </div>
          </Field>
        </FormSection>

        <FormSection title="Links and dates">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Deadline" htmlFor="fv-deadline" hint="Leave empty for rolling applications.">
              <input id="fv-deadline" type="date" value={formData.deadline} onChange={set("deadline")} className={inputClass} />
            </Field>
            <Field label="Application link" htmlFor="fv-apply">
              <input id="fv-apply" type="url" value={formData.applicationUrl} onChange={set("applicationUrl")} placeholder="https://scholarships.gov.in/…" className={inputClass} />
            </Field>
          </div>
          <Field label="Official website" htmlFor="fv-site">
            <input id="fv-site" type="url" value={formData.officialWebsite} onChange={set("officialWebsite")} placeholder="https://" className={inputClass} />
          </Field>
          <Field label="Documents required" htmlFor="fv-docs" hint="One per line works best.">
            <textarea id="fv-docs" rows={3} value={formData.requiredDocuments} onChange={set("requiredDocuments")} placeholder={"Income certificate\nMarksheets\nBonafide certificate"} className={`${inputClass} resize-y`} />
          </Field>
        </FormSection>

        <div className={`${cardClass} sticky bottom-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}>
          <label className="flex cursor-pointer items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={formData.isActive}
              onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors cursor-pointer ${formData.isActive ? "bg-emerald-500" : "bg-slate-300"}`}
            >
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${formData.isActive ? "left-[18px]" : "left-0.5"}`} />
            </button>
            <span>
              <span className="block text-sm font-semibold text-[var(--color-primary)]">{formData.isActive ? "Active" : "Inactive"}</span>
              <span className="block text-xs text-slate-500">{formData.isActive ? "Students can see and apply." : "Hidden from students for now."}</span>
            </span>
          </label>
          <div className="flex gap-2">
            <Link to={backTo} className={outlineButton}>Cancel</Link>
            <button type="submit" disabled={loading} className={primaryButton}>
              <Save size={14} aria-hidden="true" /> {loading ? "Saving…" : editing ? "Save changes" : "Add opportunity"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function FormSection({ title, children }) {
  return (
    <section className={`${cardClass} space-y-4 p-5 sm:p-6`}>
      <h2 className="border-b border-slate-100 pb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, required = false, hint, children }) {
  const Label = htmlFor ? "label" : "p";
  return (
    <div>
      <Label {...(htmlFor ? { htmlFor } : {})} className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </Label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function Toggle({ on, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
        on ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
      }`}
    >
      {on && <Check size={12} aria-hidden="true" />} {children}
    </button>
  );
}
