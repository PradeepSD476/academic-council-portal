import { Link } from "react-router-dom";
import { Briefcase, CalendarDays, CalendarRange, Eye, EyeOff, House, MapPin } from "lucide-react";
import CompanyLogo from "./CompanyLogo";
import CompensationBadge from "./CompensationBadge";
import EligibilityBadge from "./EligibilityBadge";
import FreshnessLine from "./FreshnessLine";
import SaveButton from "./SaveButton";
import ApplicationStatusButton from "./ApplicationStatusButton";
import ApplicationNote from "./ApplicationNote";
import { formatDate, seasonText } from "../lib/format";

const TYPE_LABELS = { INTERNSHIP: "Internship", FULL_TIME: "Full-time job" };
const MODE_LABELS = { ONSITE: "On-site", HYBRID: "Hybrid" };
const MAX_SKILLS = 6;

// A job-board card: role and company with a logo tile, a row of facts (place, pay, dates), the
// skills, then tags. The whole card opens the posting (the title link is stretched over it); the
// buttons sit above that link so they work on their own.
// onHide / onUnhide (P6-T9): "Not for me" on the jobs list, "Show again" in the hidden view.
export default function JobCard({ posting, isNew = false, showStatus = false, onChange, onHide, onUnhide }) {
  const skills = posting.skills ?? [];
  const expired = posting.status === "EXPIRED";
  const remote = posting.workMode === "REMOTE";
  const season = seasonText(posting);

  return (
    <div className="relative rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md sm:p-5 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[var(--color-secondary)]">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold leading-snug text-slate-900">
            <Link
              to={`/dashboard/career-vault/jobs/${posting.id}`}
              state={{ fromList: true }}
              className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
            >
              {posting.roleTitle}
            </Link>
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-slate-500">{posting.company.name}</span>
            {isNew && <Outline className="border-emerald-300 text-emerald-700">New</Outline>}
            {expired && <Outline className="border-amber-300 text-amber-700">No longer live</Outline>}
          </div>
        </div>
        <CompanyLogo name={posting.company.name} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-slate-700">
        <Fact icon={remote ? House : MapPin}>
          {remote ? "Work from home" : (
            <span className={posting.location ? "inline-block max-w-[16rem] truncate align-bottom" : "italic text-slate-500"}>
              {posting.location || "Location not stated"}
            </span>
          )}
        </Fact>
        <CompensationBadge posting={posting} />
        {season && <Fact icon={CalendarRange}>{season}</Fact>}
        {posting.deadlineStated && <Fact icon={CalendarDays}>Apply by {formatDate(posting.deadlineStated, { utc: true })}</Fact>}
      </div>

      {skills.length > 0 && (
        <p className="mt-3 text-[13px] text-slate-500">
          {skills.slice(0, MAX_SKILLS).join(" · ")}
          {skills.length > MAX_SKILLS && <span className="text-slate-400"> +{skills.length - MAX_SKILLS} more</span>}
        </p>
      )}

      <div className="mt-3.5 flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <FreshnessLine posting={posting} pill />
          {TYPE_LABELS[posting.type] && (
            <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
              <Briefcase size={12} aria-hidden="true" />
              {TYPE_LABELS[posting.type]}
            </span>
          )}
          {MODE_LABELS[posting.workMode] && <span className="text-xs text-slate-500">{MODE_LABELS[posting.workMode]}</span>}
          <EligibilityBadge eligibility={posting.eligibility} />
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-1">
          {onHide && (
            <button type="button" onClick={onHide} title="Not for me: hide it from your list" aria-label={`Not for me: hide ${posting.roleTitle}`}
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
              <EyeOff size={15} aria-hidden="true" />
            </button>
          )}
          {onUnhide && (
            <button type="button" onClick={onUnhide} className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-[var(--color-secondary)] hover:bg-sky-50 cursor-pointer">
              <Eye size={14} aria-hidden="true" /> Show again
            </button>
          )}
          <SaveButton posting={posting} onChange={onChange} />
        </div>
      </div>

      {showStatus && (
        <div className="relative z-10 mt-3 space-y-2 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Your application</span>
            <ApplicationStatusButton posting={posting} onChange={onChange} />
          </div>
          <ApplicationNote key={`${posting.applicationStatus}-${posting.applicationNote}`} posting={posting} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

function Fact({ icon, children }) {
  const Icon = icon;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Icon size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
      {children}
    </span>
  );
}

function Outline({ className, children }) {
  return <span className={`rounded-full border px-2 py-px text-[11px] font-medium ${className}`}>{children}</span>;
}
