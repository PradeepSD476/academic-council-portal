import { Link } from "react-router-dom";
import { Building2, CalendarDays, ChevronRight, Users, Wallet } from "lucide-react";
import { category, deadlineText, detailPath, genderLabel } from "../financeVault";

const MAX_BRANCHES = 5;

// One opportunity in the list: type and status, title and provider, then benefit, deadline and
// who can apply. The whole card opens the details page (the title link is stretched over it).
export default function ScholarshipCard({ scholarship }) {
  const type = category(scholarship.category);
  const deadline = deadlineText(scholarship.deadline);
  const branches = (scholarship.applicableBranch ?? []).filter((b) => b !== "ALL"); // "ALL" means no restriction
  const eligibility = scholarship.incomeEligibility ? `Income up to ${scholarship.incomeEligibility}` : genderLabel(scholarship.genderEligibility);

  return (
    <article className="relative flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[var(--color-secondary)]">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${type.tone}`}>{type.label}</span>
        <Status active={scholarship.isActive} />
      </div>

      <h2 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900">
        <Link to={detailPath(scholarship.id)} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
          {scholarship.title}
        </Link>
      </h2>
      {scholarship.provider && (
        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-500">
          <Building2 size={13} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{scholarship.provider}</span>
        </p>
      )}

      <dl className="mb-4 mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
        {scholarship.amount && <Fact icon={Wallet} label="Benefit" wide>{scholarship.amount}</Fact>}
        <Fact icon={CalendarDays} label="Deadline">{deadline ?? <span className="text-slate-500">Rolling</span>}</Fact>
        <Fact icon={Users} label="Who can apply">{eligibility}</Fact>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="truncate">
          {branches.length ? (
            <>
              {branches.slice(0, MAX_BRANCHES).join(" · ")}
              {branches.length > MAX_BRANCHES && ` +${branches.length - MAX_BRANCHES}`}
            </>
          ) : "All branches"}
          {scholarship.academicYear && ` · ${scholarship.academicYear}`}
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--color-secondary)]">
          Details <ChevronRight size={14} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function Status({ active }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${active ? "text-emerald-700" : "text-slate-500"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-300"}`} aria-hidden="true" />
      {active ? "Open" : "Closed"}
    </span>
  );
}

function Fact({ icon, label, wide = false, children }) {
  const Icon = icon;
  return (
    <div className={`min-w-0 ${wide ? "col-span-2" : ""}`}>
      <dt className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        <Icon size={12} aria-hidden="true" /> {label}
      </dt>
      <dd className="mt-0.5 truncate text-slate-800">{children}</dd>
    </div>
  );
}
