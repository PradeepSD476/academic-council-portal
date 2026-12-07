import { useCallback, useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Briefcase, CalendarRange, ChevronRight, ClipboardCheck, ExternalLink, Flag, GraduationCap, Hourglass, House, MapPin, SearchX, Share2, Users, Wallet } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { careersApi, errorMessage } from "../../api/careersApi";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import CompanyLogo from "./components/CompanyLogo";
import CompensationBadge from "./components/CompensationBadge";
import EligibilityBadge from "./components/EligibilityBadge";
import FreshnessLine from "./components/FreshnessLine";
import SourceLinks from "./components/SourceLinks";
import ExperiencePanel from "./components/ExperiencePanel";
import SubmitLinkModal from "./components/SubmitLinkModal";
import EmptyState from "./components/EmptyState";
import SaveButton from "./components/SaveButton";
import JobDescription from "./components/JobDescription";
import ApplicationStatusButton from "./components/ApplicationStatusButton";
import SharePosting from "./components/SharePosting";
import ApplyNudge from "./components/ApplyNudge";
import ApplicationNote from "./components/ApplicationNote";
import ReportProblemDialog from "./components/ReportProblemDialog";
import { applyNudgeAt, recordApplyClick } from "./lib/applyNudge";
import AdminBar from "./components/AdminBar";
import { collectedBy, formatDate, safeHref, seasonText } from "./lib/format";

const TYPE_LABELS = { INTERNSHIP: "Internship", FULL_TIME: "Full-time job" };
const MODE_LABELS = { ONSITE: "On-site", HYBRID: "Hybrid", REMOTE: "Work from home" };
const YEAR_NAMES = ["1st", "2nd", "3rd", "4th", "5th"];
const sectionTitle = "text-[15px] font-semibold text-slate-900";
const pill = "inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600";

// Career Vault › Jobs & Internships › role. "Jobs & Internships" goes back to the filtered list the
// student came from when there is one.
function Breadcrumb({ title }) {
  const location = useLocation();
  const navigate = useNavigate();
  const toList = (event) => {
    if (!location.state?.fromList) return;
    event.preventDefault();
    navigate(-1);
  };
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px] text-slate-500">
      <Link to="/dashboard/career-vault" className="shrink-0 hover:text-slate-900">Career Vault</Link>
      <ChevronRight size={14} className="shrink-0" aria-hidden="true" />
      <Link to="/dashboard/career-vault/jobs" onClick={toList} className="shrink-0 hover:text-slate-900">Jobs & Internships</Link>
      {title && (
        <>
          <ChevronRight size={14} className="shrink-0" aria-hidden="true" />
          <span className="truncate text-slate-800" aria-current="page">{title}</span>
        </>
      )}
    </nav>
  );
}

// One labelled fact in the header grid ("PAY · ₹40,000 per month").
function Fact({ icon, label, children }) {
  const Icon = icon;
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        <Icon size={13} aria-hidden="true" /> {label}
      </dt>
      <dd className="mt-1 text-[13px] text-slate-800">{children}</dd>
    </div>
  );
}

function EligibilityDetails({ posting }) {
  const e = posting.eligibility;
  return (
    <section aria-labelledby="elig-title" className="space-y-2">
      <h2 id="elig-title" className={sectionTitle}>Eligibility</h2>
      <EligibilityBadge eligibility={e} />
      {e.status !== "NOT_STATED" && (
        <dl className="space-y-1 text-[13px] text-slate-700">
          <div><dt className="inline text-slate-500">Branches: </dt><dd className="inline">{posting.eligibleBranches.length ? posting.eligibleBranches.join(", ") : "not stated"}</dd></div>
          {posting.eligibleGradYears?.length > 0 && <div><dt className="inline text-slate-500">Graduating in: </dt><dd className="inline">{posting.eligibleGradYears.join(", ")}</dd></div>}
          <div><dt className="inline text-slate-500">Years: </dt><dd className="inline">{posting.eligibleYears.length ? posting.eligibleYears.map((y) => YEAR_NAMES[y - 1] ?? y).join(", ") : "not stated"}</dd></div>
          <div><dt className="inline text-slate-500">Minimum CPI: </dt><dd className="inline">{posting.minCpi ?? "not stated"}</dd></div>
        </dl>
      )}
    </section>
  );
}

// The student's own tracking for this posting: status, note and the anonymous applied count.
function YourApplication({ posting, onChange }) {
  return (
    <section aria-labelledby="app-title" className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="app-title" className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
          <ClipboardCheck size={15} className="text-slate-500" aria-hidden="true" /> Your application
        </h2>
        <ApplicationStatusButton key={posting.applicationStatus ?? "none"} posting={posting} onChange={onChange} />
        <span className="text-xs text-slate-500">Only you can see this. Tracked postings are listed under Saved.</span>
      </div>
      <div className="mt-2"><ApplicationNote key={`${posting.applicationStatus}-${posting.applicationNote}`} posting={posting} onChange={onChange} /></div>
    </section>
  );
}

// P7-T4: an anonymous +1 for ACC's usage numbers. Best effort: the click must work even if this fails.
const countApplyClick = (id) => careersApi.countApplyClick(id).catch((err) => console.warn("Apply click not counted", err?.message));

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const status = useCareersStatus(user?.id);
  const [posting, setPosting] = useState(null);
  const [error, setError] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (!status.enabled) return undefined;
    let alive = true;
    setError(null);
    careersApi.getPosting(id)
      .then((p) => { if (alive) setPosting(p); })
      .catch((err) => {
        if (!alive) return;
        const code = err?.response?.data?.error;
        setError(code === "NOT_FOUND" || code === "VALIDATION_ERROR" ? "GONE" : code === "CAREERS_DISABLED" ? "DISABLED" : errorMessage(err, "Could not load this posting."));
      });
    return () => { alive = false; };
  }, [id, status.enabled, reloadKey]);

  // A new posting id starts from the skeleton; a reload after an admin action keeps the page.
  useEffect(() => setPosting(null), [id]);

  // "Did you apply?" (P6-T4): read from this browser on every render, and again when the student
  // comes back to this tab from the company's site.
  const [, setReturned] = useState(0);
  const [nudgeHidden, setNudgeHidden] = useState(false);
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === "visible") setReturned((n) => n + 1); };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);
  const mergePosting = useCallback((changes) => setPosting((p) => ({ ...p, ...changes })), []);

  if (status.loading) return <div className="mx-auto h-64 max-w-4xl animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />;
  if (!status.enabled || error === "DISABLED") {
    return <EmptyState icon={SearchX} title="Jobs & Internships isn't open yet." detail="The Academic Council will announce it when it is ready." />;
  }
  if (error) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Breadcrumb />
        {error === "GONE"
          ? <EmptyState icon={SearchX} title="This posting is not available." detail="It may have closed or been removed. Other openings are still listed." />
          : <EmptyState icon={SearchX} title="This posting could not be loaded." detail={error} />}
      </div>
    );
  }
  if (!posting) {
    return (
      <div className="mx-auto max-w-4xl space-y-4" aria-hidden="true">
        <div className="h-4 w-64 animate-pulse rounded bg-slate-100" />
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const applyHref = posting.status === "EXPIRED" ? null : safeHref(posting.applyUrl);
  const nudgeAt = nudgeHidden ? null : applyNudgeAt(posting.id, posting.applicationStatus);
  const season = seasonText(posting);
  const companyPage = `/dashboard/career-vault/companies/${posting.company.slug}`;
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Breadcrumb title={posting.roleTitle} />

      {status.isCareerAdmin && posting.adminInfo && <AdminBar info={posting.adminInfo} onChanged={reload} />}
      {nudgeAt && <ApplyNudge posting={posting} at={nudgeAt} onApplied={mergePosting} onDismiss={() => setNudgeHidden(true)} />}

      <article className="rounded-xl border border-slate-200 bg-white">
        <header className="space-y-4 p-5 sm:p-6">
          {posting.status !== "LIVE" && (
            <span className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
              {status.isCareerAdmin ? `Admin preview · ${posting.status.replace("_", " ")}` : "No longer live"}
            </span>
          )}
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-2xl">{posting.roleTitle}</h1>
              <Link to={companyPage} className="mt-1 inline-block text-[14px] font-medium text-slate-500 hover:text-slate-900 hover:underline">{posting.company.name}</Link>
            </div>
            <CompanyLogo name={posting.company.name} className="h-14 w-14 text-base" />
          </div>

          <p className="flex items-center gap-1.5 text-[13px] text-slate-700">
            {posting.workMode === "REMOTE" ? <House size={15} className="text-slate-400" aria-hidden="true" /> : <MapPin size={15} className="text-slate-400" aria-hidden="true" />}
            {posting.workMode === "REMOTE" ? "Work from home" : <span className={posting.location ? "" : "italic text-slate-500"}>{posting.location || "Location not stated"}</span>}
          </p>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Fact icon={Wallet} label={posting.type === "FULL_TIME" ? "CTC (annual)" : "Pay"}><CompensationBadge posting={posting} /></Fact>
            <Fact icon={CalendarRange} label={posting.type === "INTERNSHIP" ? "Internship" : "Start"}>{season || <span className="text-slate-500">Not stated</span>}</Fact>
            <Fact icon={GraduationCap} label="Eligibility"><EligibilityBadge eligibility={posting.eligibility} /></Fact>
            <Fact icon={Hourglass} label="Apply by">
              {posting.deadlineStated ? formatDate(posting.deadlineStated, { utc: true }) : <span className="text-slate-500">Not stated</span>}
            </Fact>
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <FreshnessLine posting={posting} pill />
            {TYPE_LABELS[posting.type] && <span className={pill}><Briefcase size={12} aria-hidden="true" />{TYPE_LABELS[posting.type]}</span>}
            {MODE_LABELS[posting.workMode] && posting.workMode !== "REMOTE" && <span className={pill}>{MODE_LABELS[posting.workMode]}</span>}
            {posting.ppoMentioned === true && <span className={pill}>PPO mentioned</span>}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            {posting.appliedCount ? (
              <p className="flex items-center gap-1.5 text-[13px] text-slate-600" title="Counted anonymously from tracking on the portal; the real number may be higher.">
                <Users size={16} className="text-slate-400" aria-hidden="true" />
                {posting.appliedCount} students from campus applied
              </p>
            ) : <span />}
            <div className="ml-auto flex items-center gap-1">
              <SaveButton key={`${posting.id}-${posting.saved}`} posting={posting} />
              {posting.status === "LIVE" && <SharePosting posting={posting} />}
              {applyHref && (
                <a
                  href={applyHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => { recordApplyClick(posting.id); setNudgeHidden(false); countApplyClick(posting.id); }}
                  className="ml-2 inline-flex items-center gap-1.5 rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90"
                >
                  Apply now <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <YourApplication posting={posting} onChange={mergePosting} />
        </header>

        <div className="space-y-7 border-t border-slate-200 p-5 sm:p-6">
          <section aria-labelledby="desc-title" className="space-y-2">
            <h2 id="desc-title" className={sectionTitle}>About the job</h2>
            {/* Plain text from the source, laid out as headings and lists, never rendered as HTML. */}
            <JobDescription text={posting.descriptionText} />
          </section>

          {posting.skills?.length > 0 && (
            <section aria-labelledby="skills-title" className="space-y-2">
              <h2 id="skills-title" className={sectionTitle}>Skill(s) required</h2>
              <ul className="flex flex-wrap gap-2">
                {posting.skills.map((s) => <li key={s} className="rounded-full bg-slate-100 px-3 py-1 text-[13px] text-slate-700">{s}</li>)}
              </ul>
            </section>
          )}

          <section aria-labelledby="pay-title" className="space-y-1.5">
            <h2 id="pay-title" className={sectionTitle}>{posting.type === "FULL_TIME" ? "Salary" : "Pay"}</h2>
            <p className="text-[13px] text-slate-700"><CompensationBadge posting={posting} /></p>
            {posting.compensationRaw && <p className="text-xs text-slate-500">As written by the source: <q className="text-slate-700">{posting.compensationRaw}</q></p>}
          </section>

          <EligibilityDetails posting={posting} />

          <ExperiencePanel company={posting.company} count={posting.companyExperienceCount} recent={posting.companyExperiences} />

          <SourceLinks observations={posting.observations} />

          <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <p className="flex-1">{collectedBy(posting.extractionTier)} Always check the details on the company's own page before applying.</p>
            <button type="button" onClick={() => setSharing(true)} className="inline-flex items-center gap-1 font-medium text-[var(--color-secondary)] hover:underline cursor-pointer">
              <Share2 size={13} aria-hidden="true" /> Share another job link
            </button>
            {posting.status === "LIVE" && (posting.reportedByMe ? (
              <span className="inline-flex items-center gap-1"><Flag size={13} aria-hidden="true" /> You reported a problem</span>
            ) : (
              <button type="button" onClick={() => setReporting(true)} className="inline-flex items-center gap-1 font-medium hover:text-rose-700 cursor-pointer">
                <Flag size={13} aria-hidden="true" /> Report a problem
              </button>
            ))}
          </footer>
        </div>
      </article>

      {sharing && <SubmitLinkModal onClose={() => setSharing(false)} />}
      {reporting && <ReportProblemDialog postingId={posting.id} onClose={() => setReporting(false)} onReported={() => { setReporting(false); setPosting((p) => ({ ...p, reportedByMe: true })); }} />}
    </div>
  );
}
