import { Link } from "react-router-dom";
import { MessageSquareText } from "lucide-react";
import { plural } from "../lib/format";

const TYPE_LABELS = { INTERNSHIP: "Internship", PLACEMENT: "Placement", STARTUP: "Startup" };

// On the job detail page: what seniors wrote about this company, linking to the company page.
export default function ExperiencePanel({ company, count, recent = [] }) {
  const companyPage = `/dashboard/career-vault/companies/${company.slug}`;
  return (
    <section aria-labelledby="company-title" className="space-y-2">
      <h2 id="company-title" className="text-[15px] font-semibold text-slate-900">About {company.name}</h2>
      {count > 0 ? (
        <>
          <Link to={companyPage} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-secondary)] hover:underline">
            <MessageSquareText size={14} aria-hidden="true" /> {plural(count, "past experience")} at {company.name} →
          </Link>
          <ul className="mt-2 space-y-1.5">
            {recent.map((e) => (
              <li key={e.id} className="text-[13px] text-slate-600">
                <Link to={companyPage} className="hover:text-slate-900 hover:underline">{e.title}</Link>
                {TYPE_LABELS[e.experienceType] && <span className="text-slate-500"> · {TYPE_LABELS[e.experienceType]}</span>}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[13px] text-slate-600">
          No experiences shared about {company.name} yet. <Link to={companyPage} className="font-medium text-[var(--color-secondary)] hover:underline">Company page →</Link>
        </p>
      )}
    </section>
  );
}
