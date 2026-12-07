import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, FileText, Info, X } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../context/auth/authContext";
import { forumApi } from "../../api/forumApi";
import { getFilePath } from "../../lib/getFilePath";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import CompanyPicker from "../Careers/components/CompanyPicker";
import SeniorReportFields from "../Careers/components/SeniorReportFields";
import { reportPayload } from "../Careers/lib/seniorReports";
import RichTextEditor from "./RichTextEditor";
import { DOMAINS, EXPERIENCE_TYPES, isBlank } from "./experiences";

const LIST_PATH = "/dashboard/career-vault";
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const fieldClass = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]";

// Submit an experience. It goes to the career admins for review before it is published.
export default function ShareExperiencePage() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const careers = useCareersStatus(user?.id);
  const [title, setTitle] = useState("");
  const [experienceType, setExperienceType] = useState("");
  const [domain, setDomain] = useState("");
  const [company, setCompany] = useState(null); // { value: companyId, label: name }
  const [report, setReport] = useState({}); // optional stipend / CTC / rounds / year
  const [description, setDescription] = useState("");
  const [resume, setResume] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const problem = () => {
    if (!title.trim()) return "Please enter a title.";
    if (!experienceType) return "Please choose the experience type.";
    if (!domain) return "Please choose a domain.";
    if (isBlank(description)) return "Please write about your experience.";
    if (resume && resume.type !== "application/pdf") return "The resume must be a PDF.";
    if (resume && resume.size > MAX_RESUME_BYTES) return "The resume must be 5 MB or smaller.";
    return null;
  };

  const submit = async (event) => {
    event.preventDefault();
    const message = problem();
    if (message) return toast.error(message);

    setSubmitting(true);
    try {
      let resumeUrl = null;
      if (resume) {
        resumeUrl = (await getFilePath({ file: resume, folder: "resumes" }))?.filePath;
        if (!resumeUrl) throw new Error("Couldn't upload the resume. Please try again.");
      }
      await forumApi.submitPost({
        title: title.trim(),
        description,
        experienceType,
        domain,
        status: "DRAFT",
        resumeUrl,
        ...(careers.enabled && company ? { companyId: company.value } : {}),
        ...(careers.enabled ? reportPayload(report, experienceType) : {}),
      });
      toast.success("Submitted! It will appear once an admin approves it.");
      navigate(LIST_PATH);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Couldn't submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link to={LIST_PATH} className="inline-flex items-center gap-1 text-[13px] text-slate-500 hover:text-slate-900">
          <ChevronLeft size={15} aria-hidden="true" />
          Career Vault
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Share your experience</h1>
        <p className="mt-1 text-[13px] text-slate-500">Your placement, internship or startup story helps juniors prepare.</p>
      </div>

      <p className="flex items-start gap-2 rounded-lg border border-sky-100 bg-sky-50 px-3.5 py-2.5 text-[13px] text-sky-800">
        <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        An admin reviews every post before it goes public.
      </p>

      <form onSubmit={submit} className="space-y-6">
        <Field label="Title" htmlFor="experience-title" required>
          <input id="experience-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} placeholder="e.g. SDE internship interview at Google" className={fieldClass} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Experience type" htmlFor="experience-type" required>
            <select id="experience-type" value={experienceType} onChange={(e) => setExperienceType(e.target.value)} className={fieldClass}>
              <option value="">Choose type…</option>
              {EXPERIENCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Domain" htmlFor="experience-domain" required>
            <select id="experience-domain" value={domain} onChange={(e) => setDomain(e.target.value)} className={fieldClass}>
              <option value="">Choose domain…</option>
              {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
        </div>

        {careers.enabled && (
          <>
            <Field label="Company" htmlFor="experience-company" hint="Optional. Links your post to the company page, next to its open roles.">
              <CompanyPicker inputId="experience-company" value={company} onChange={setCompany} />
            </Field>
            <SeniorReportFields experienceType={experienceType} value={report} onChange={setReport} />
          </>
        )}

        <Field label="Your experience" required>
          <RichTextEditor
            value={description}
            onChange={setDescription}
            minHeight="16rem"
            label="Your experience"
            placeholder="Rounds, questions asked, how you prepared, what you'd do differently…"
          />
        </Field>

        <Field label="Resume" htmlFor="experience-resume" hint="Optional. PDF, up to 5 MB.">
          {resume ? (
            <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700">
              <FileText size={15} className="shrink-0 text-rose-600" aria-hidden="true" />
              <span className="truncate">{resume.name}</span>
              <span className="shrink-0 text-slate-400">{Math.round(resume.size / 1024)} KB</span>
              <button type="button" onClick={() => setResume(null)} aria-label="Remove resume" className="ml-auto rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <input
              id="experience-resume"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setResume(e.target.files?.[0] || null)}
              className="block w-full text-[13px] text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-[13px] file:font-medium file:text-slate-700 hover:file:bg-slate-50 file:cursor-pointer"
            />
          )}
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-5">
          <Link to={LIST_PATH} className="rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed">
            {submitting ? "Submitting…" : "Submit for review"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, htmlFor, required = false, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[13px] font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-600" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
