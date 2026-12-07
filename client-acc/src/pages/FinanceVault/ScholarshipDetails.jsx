import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, Check, ChevronRight, ExternalLink, Globe, GraduationCap, Hourglass, IndianRupee, Link2, Users, Wallet } from "lucide-react";
import toast from "react-hot-toast";
import { financeVaultApi } from "../../api/financeVaultApi";
import CompanyLogo from "../Careers/components/CompanyLogo";
import JobDescription from "../Careers/components/JobDescription";
import { category, deadlineText, genderLabel } from "./financeVault";

const LIST_PATH = "/dashboard/finance-vault";
const sectionTitle = "text-[15px] font-semibold text-slate-900";

// One Finance Vault opportunity: key facts and the apply links up top, then the full text.
export default function ScholarshipDetails() {
  const { id } = useParams();
  const [scholarship, setScholarship] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    financeVaultApi.get(id, controller.signal)
      .then((data) => { setScholarship(data); setStatus(data ? "ready" : "missing"); })
      .catch((err) => { if (!controller.signal.aborted) setStatus(err.response?.status === 404 ? "missing" : "error"); });
    return () => controller.abort();
  }, [id]);

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-4xl space-y-4" aria-hidden="true">
        <div className="h-4 w-56 animate-pulse rounded bg-slate-100" />
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }
  if (status !== "ready") {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center">
        <p className="text-[15px] font-semibold text-slate-900">{status === "missing" ? "Opportunity not found" : "Couldn't load this opportunity"}</p>
        <p className="mt-1 text-[13px] text-slate-500">{status === "missing" ? "It may have been removed." : "Check your connection and try again."}</p>
        <Link to={LIST_PATH} className="mt-4 inline-block text-[13px] font-semibold text-[var(--color-secondary)] hover:underline">Back to Finance Vault</Link>
      </div>
    );
  }

  const type = category(scholarship.category);
  const branches = (scholarship.applicableBranch ?? []).filter((b) => b !== "ALL");
  const groups = [
    { label: "Branches", items: branches },
    { label: "Social categories", items: scholarship.subCategory ?? [] },
    { label: "States / domicile", items: scholarship.state ?? [] },
  ].filter((g) => g.items.length > 0);

  const deadline = deadlineText(scholarship.deadline);
  const days = daysLeft(scholarship.deadline);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px] text-slate-500">
        <Link to={LIST_PATH} className="shrink-0 hover:text-slate-900">Finance Vault</Link>
        <ChevronRight size={14} className="shrink-0" aria-hidden="true" />
        <span className="truncate text-slate-800" aria-current="page">{scholarship.title}</span>
      </nav>

      <article className="rounded-xl border border-slate-200 bg-white">
        <header className="space-y-4 p-5 sm:p-6">
          {!scholarship.isActive && (
            <span className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">Closed: not accepting applications</span>
          )}
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-2xl">{scholarship.title}</h1>
              <p className="mt-1 text-[14px] font-medium text-slate-500">{scholarship.provider || type.label}</p>
            </div>
            <CompanyLogo name={scholarship.provider || scholarship.title} className="h-14 w-14 text-base" />
          </div>

          <p className="flex items-center gap-1.5 text-[13px] text-slate-700">
            <Users size={15} className="text-slate-400" aria-hidden="true" />
            {genderLabel(scholarship.genderEligibility)}{branches.length > 0 ? ` · ${branches.join(", ")}` : " · all branches"}
          </p>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Fact icon={Wallet} label="Benefit">{scholarship.amount || <Muted>Not stated</Muted>}</Fact>
            <Fact icon={IndianRupee} label="Income limit">{scholarship.incomeEligibility || <Muted>No limit</Muted>}</Fact>
            <Fact icon={GraduationCap} label="Academic year">{scholarship.academicYear || <Muted>Any</Muted>}</Fact>
            <Fact icon={Hourglass} label="Apply by">{deadline || <Muted>Rolling</Muted>}</Fact>
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${type.tone}`}>{type.label}</span>
            <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${scholarship.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${scholarship.isActive ? "bg-emerald-500" : "bg-slate-400"}`} aria-hidden="true" />
              {scholarship.isActive ? "Open" : "Closed"}
            </span>
            {(scholarship.subCategory ?? []).map((c) => <span key={c} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{c}</span>)}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <p className="flex items-center gap-1.5 text-[13px] text-slate-600">
              <CalendarDays size={16} className="text-slate-400" aria-hidden="true" />
              {days === null ? "No fixed deadline" : days < 0 ? `Deadline passed on ${deadline}` : days === 0 ? "Last day to apply" : `${days} ${days === 1 ? "day" : "days"} left to apply`}
            </p>
            <div className="ml-auto flex items-center gap-1">
              <CopyLinkButton />
              {scholarship.officialWebsite && (
                <a href={scholarship.officialWebsite} target="_blank" rel="noopener noreferrer" title="Official website" aria-label="Official website" className={iconButton}>
                  <Globe size={17} aria-hidden="true" />
                </a>
              )}
              {scholarship.applicationUrl && scholarship.isActive && (
                <a href={scholarship.applicationUrl} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-1.5 rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90">
                  Apply now <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </header>

        <div className="space-y-7 border-t border-slate-200 p-5 sm:p-6">
          {scholarship.description && (
            <Section id="fv-about" title={`About the ${type.label.toLowerCase()}`}>
              <JobDescription text={scholarship.description} />
            </Section>
          )}
          {scholarship.eligibilityCriteria && (
            <Section id="fv-eligibility" title="Eligibility">
              <JobDescription text={scholarship.eligibilityCriteria} />
            </Section>
          )}
          {groups.length > 0 && (
            <Section id="fv-who" title="Who can apply">
              <dl className="space-y-3">
                {groups.map((g) => (
                  <div key={g.label}>
                    <dt className="mb-1.5 text-xs text-slate-500">{g.label}</dt>
                    <dd className="flex flex-wrap gap-2">
                      {g.items.map((item) => <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-[13px] text-slate-700">{item}</span>)}
                    </dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}
          {scholarship.requiredDocuments && (
            <Section id="fv-documents" title="Documents required">
              <JobDescription text={scholarship.requiredDocuments} />
            </Section>
          )}
          <p className="border-t border-slate-100 pt-4 text-xs text-slate-500">Always confirm the details on the provider's official page before applying.</p>
        </div>
      </article>
    </div>
  );
}

const iconButton = "flex h-9 w-9 items-center justify-center rounded-md text-[var(--color-secondary)] hover:bg-sky-50 cursor-pointer";

// Whole days from today to the deadline (negative once it has passed), or null with no deadline.
function daysLeft(date) {
  if (!date) return null;
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((start(new Date(date)) - start(new Date())) / 86400000);
}

function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link.");
    }
  };
  return (
    <button type="button" onClick={copy} title={copied ? "Copied" : "Copy link"} aria-label={copied ? "Link copied" : "Copy link"} className={iconButton}>
      {copied ? <Check size={17} aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />}
    </button>
  );
}

function Section({ id, title, children }) {
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className={sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

function Fact({ icon, label, children }) {
  const Icon = icon;
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        <Icon size={13} aria-hidden="true" /> {label}
      </dt>
      <dd className="mt-1 break-words text-[13px] text-slate-800">{children}</dd>
    </div>
  );
}

const Muted = ({ children }) => <span className="text-slate-500">{children}</span>;
