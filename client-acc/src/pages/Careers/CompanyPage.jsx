import { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Building2, ChevronRight, ExternalLink, SearchX } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { careersApi, errorMessage } from "../../api/careersApi";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import CareerVaultTabs from "./components/CareerVaultTabs";
import EmptyState from "./components/EmptyState";
import ExperienceCard from "./components/ExperienceCard";
import ExperienceAdminActions from "./components/ExperienceAdminActions";
import JobCard from "./components/JobCard";
import CompanyLogo from "./components/CompanyLogo";
import SeniorReportsCard from "./components/SeniorReportsCard";
import { safeHref } from "./lib/format";

const sectionTitle = "text-[15px] font-semibold text-slate-900";

function Breadcrumb({ name }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px] text-slate-500">
      <Link to="/dashboard/career-vault/companies" className="shrink-0 hover:text-slate-900">Companies</Link>
      {name && (
        <>
          <ChevronRight size={14} className="shrink-0" aria-hidden="true" />
          <span className="truncate text-slate-800" aria-current="page">{name}</span>
        </>
      )}
    </nav>
  );
}

function Stat({ value, label, title }) {
  return (
    <div className="flex flex-col-reverse" title={title}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-base font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

export default function CompanyPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const status = useCareersStatus(user?.id);
  const [company, setCompany] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!status.enabled) return undefined;
    let alive = true;
    setCompany(null);
    setError(null);
    careersApi.getCompany(slug)
      .then((c) => { if (alive) setCompany(c); })
      .catch((err) => {
        if (!alive) return;
        const data = err?.response?.data;
        // A merged company's old link goes to the company it was merged into.
        if (data?.details?.movedTo) return navigate(`/dashboard/career-vault/companies/${data.details.movedTo}`, { replace: true });
        setError(data?.error === "NOT_FOUND" ? "GONE" : data?.error === "CAREERS_DISABLED" ? "DISABLED" : errorMessage(err, "Could not load this company."));
      });
    return () => { alive = false; };
  }, [slug, status.enabled, navigate]);

  if (status.loading) return <div className="mx-auto h-64 max-w-3xl animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />;
  if (!status.enabled || error === "DISABLED") {
    return <EmptyState icon={Building2} title="Companies isn't open yet." detail="The Academic Council will announce it when it is ready." />;
  }
  if (error) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Breadcrumb />
        {error === "GONE"
          ? <EmptyState icon={SearchX} title="This company page does not exist." detail="The link may be old. Other companies are still listed." />
          : <EmptyState icon={SearchX} title="This company could not be loaded." detail={error} />}
      </div>
    );
  }
  if (!company) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" aria-hidden="true">
        <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const website = safeHref(company.website);
  const { openRoles, experiences, appliedStudents } = company.counts;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Breadcrumb name={company.name} />
      <CareerVaultTabs />

      <header className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <CompanyLogo name={company.name} className="h-14 w-14 text-base" />
          <div className="min-w-0">
            <h1 className="break-words text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{company.name}</h1>
            {website && (
              <a href={website} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-[var(--color-secondary)] hover:underline">
                {new URL(website).hostname.replace(/^www\./, "")} <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t border-slate-100 pt-4">
          <Stat value={openRoles} label={openRoles === 1 ? "open role" : "open roles"} />
          <Stat value={experiences} label={experiences === 1 ? "experience from seniors" : "experiences from seniors"} />
          {appliedStudents && (
            <Stat value={appliedStudents} label="students applied"
              title="Other students who marked one of this company's roles as applied on the portal, counted anonymously. The real number may be higher." />
          )}
        </dl>
      </header>

      <section aria-labelledby="roles-title" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="roles-title" className={sectionTitle}>Open roles</h2>
          {openRoles > company.postings.length && (
            <Link to={`/dashboard/career-vault/jobs?q=${encodeURIComponent(company.name)}`} className="text-[13px] font-medium text-[var(--color-secondary)] hover:underline">
              See all {openRoles}
            </Link>
          )}
        </div>
        {company.postings.length
          ? <ul className="space-y-3">{company.postings.map((p) => <li key={p.id}><JobCard posting={p} /></li>)}</ul>
          : <EmptyState title={`No open roles at ${company.name} right now.`} detail="Openings appear here after ACC reviews them." />}
      </section>

      <SeniorReportsCard reports={company.seniorReports} />

      <section aria-labelledby="exp-title" className="space-y-1">
        <h2 id="exp-title" className={sectionTitle}>Experiences from seniors</h2>
        {company.experiences.length
          ? (
            <ul className="divide-y divide-slate-200 border-y border-slate-200">
              {company.experiences.map((e) => (
                <li key={e.id}>
                  <ExperienceCard experience={e} />
                  {status.isCareerAdmin && (
                    <div className="pb-3">
                      <ExperienceAdminActions experience={e} companyName={company.name}
                        onRemoved={(id) => setCompany((c) => ({ ...c, experiences: c.experiences.filter((x) => x.id !== id) }))} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )
          : <div className="pt-2"><EmptyState title={`No experiences shared about ${company.name} yet.`} detail="Interviewed or interned here? Share your experience in Career Vault." action="Share experience" onAction={() => navigate("/dashboard/career-vault/share")} /></div>}
      </section>
    </div>
  );
}
