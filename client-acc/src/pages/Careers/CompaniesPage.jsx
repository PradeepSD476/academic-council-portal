import { useContext, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Building2, ChevronLeft, ChevronRight, Search, SearchX } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { careersApi, errorMessage } from "../../api/careersApi";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import CareerVaultTabs from "./components/CareerVaultTabs";
import CompanyLogo from "./components/CompanyLogo";
import DraftInput from "./components/DraftInput";
import EmptyState from "./components/EmptyState";
import PageTitle from "./components/PageTitle";
import { plural } from "./lib/format";

const SUBTITLE = "Companies with open roles or experiences shared by seniors.";
const SUBTITLE_ALL = "Every company approved by ACC, including those with no open roles or experiences yet."; // B-35
const pagerButton = "flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer";

// A company-directory card: logo and name, counts as figures, and an "open roles" button.
// The whole card opens the company page (the name link is stretched over it).
function CompanyCard({ company }) {
  return (
    <div className="relative rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[var(--color-secondary)]">
      <div className="flex items-center gap-3">
        <CompanyLogo name={company.name} className="h-9 w-9 text-xs" />
        <h2 className="min-w-0 truncate text-[15px] font-semibold text-slate-900">
          <Link to={`/dashboard/career-vault/companies/${company.slug}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
            {company.name}
          </Link>
        </h2>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <dl className="flex gap-6">
          <Stat value={company.openRoles} label={company.openRoles === 1 ? "open role" : "open roles"} />
          <Stat value={company.experiences} label={company.experiences === 1 ? "experience" : "experiences"} />
        </dl>
        {company.openRoles > 0 && (
          <Link
            to={`/dashboard/career-vault/jobs?q=${encodeURIComponent(company.name)}`}
            className="relative z-10 shrink-0 rounded-full border border-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-900 hover:text-white"
          >
            {plural(company.openRoles, "open role")}
          </Link>
        )}
      </div>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    // Figure above its label, as in a company directory; the label stays first for screen readers.
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

export default function CompaniesPage() {
  const { user } = useContext(AuthContext);
  const status = useCareersStatus(user?.id);
  const [search, setSearch] = useSearchParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const q = search.get("q") ?? "";
  const page = Number(search.get("page")) || 1;
  const all = search.get("all") === "1";
  useEffect(() => {
    if (!status.enabled) return undefined;
    let alive = true;
    careersApi.listCompanies({ q: q || undefined, page, all: all ? "true" : undefined })
      .then((res) => { if (alive) { setResult(res); setError(null); } })
      .catch((err) => { if (alive) setError(err?.response?.data?.error === "CAREERS_DISABLED" ? "DISABLED" : errorMessage(err, "Could not load companies.")); });
    return () => { alive = false; };
  }, [q, page, all, status.enabled]);

  const go = (changes) => setSearch((prev) => {
    const next = new URLSearchParams(prev);
    for (const [k, v] of Object.entries(changes)) { if (v) next.set(k, String(v)); else next.delete(k); }
    return next;
  });

  if (status.loading) return <div className="mx-auto h-64 max-w-3xl animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />;
  if (!status.enabled || error === "DISABLED") {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <PageTitle title="Companies" subtitle={SUBTITLE} />
        <EmptyState icon={Building2} title="Companies isn't open yet." detail="The Academic Council will announce it when it is ready." />
      </div>
    );
  }

  const total = result?.pagination?.total ?? 0;
  const totalPages = result?.pagination?.totalPages ?? 0;
  let body;
  if (error) body = <EmptyState icon={SearchX} title="Companies could not be loaded." detail={error} />;
  else if (!result) body = <div className="space-y-3" aria-hidden="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />)}</div>;
  else if (total === 0) {
    body = q
      ? <EmptyState icon={SearchX} title={`No company matches "${q}".`} detail={all ? "No approved company has that name." : "Only companies with open roles or shared experiences are listed. Try \"Show all companies\"."} action="Clear search" onAction={() => go({ q: "", page: "" })} />
      : <EmptyState icon={Building2} title="No companies to show yet." detail={all ? "No company has been approved yet." : "Companies appear here once they have open roles or shared experiences."} />;
  } else {
    body = (
      <ul className="space-y-3">
        {result.data.map((c) => <li key={c.id}><CompanyCard company={c} /></li>)}
      </ul>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageTitle title="Companies" subtitle={all ? SUBTITLE_ALL : SUBTITLE} />
      <CareerVaultTabs />
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <label htmlFor="companies-search" className="sr-only">Search companies</label>
        <DraftInput
          id="companies-search"
          type="search"
          value={q}
          onCommit={(v) => go({ q: v.trim(), page: "" })}
          placeholder="Company name"
          maxLength={100}
          className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-sm placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-slate-500" aria-live="polite">{result && total > 0 ? plural(total, "company", "companies") : ""}</p>
        <label className="inline-flex items-center gap-2 text-[13px] text-slate-600 cursor-pointer">
          <input type="checkbox" checked={all} onChange={(e) => go({ all: e.target.checked ? "1" : "", page: "" })} className="accent-[var(--color-secondary)] cursor-pointer" />
          Show all companies
        </label>
      </div>
      {body}
      {totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between pt-2 text-[13px] text-slate-500">
          <button type="button" disabled={page <= 1} onClick={() => go({ page: page - 1 > 1 ? page - 1 : "" })} className={pagerButton}><ChevronLeft size={14} aria-hidden="true" /> Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => go({ page: page + 1 })} className={pagerButton}>Next <ChevronRight size={14} aria-hidden="true" /></button>
        </nav>
      )}
    </div>
  );
}
