import { Link } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { deadlineRows } from "../lib/deadlines";
import { formatDate } from "../lib/format";

// Saved page: the deadlines sources stated for the student's saved and tracked postings
// (P6-T6, F-20 in-app). Postings without a stated deadline are not listed here.
export default function SavedDeadlines({ items }) {
  const rows = deadlineRows(items);
  if (!rows.length) return null;
  return (
    <section aria-labelledby="deadlines-title" className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 id="deadlines-title" className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
        <CalendarDays size={15} className="text-slate-400" aria-hidden="true" /> Upcoming deadlines
      </h2>
      <ul className="mt-3 divide-y divide-slate-100">
        {rows.map(({ posting, date, passed }) => (
          <li key={posting.id} className={`py-2 flex flex-col sm:flex-row sm:items-baseline gap-x-4 gap-y-0.5 text-[13px] ${passed ? "text-slate-400" : "text-slate-700"}`}>
            <span className="shrink-0 w-32 font-medium tabular-nums">
              {formatDate(`${date}T00:00:00Z`, { utc: true })}{passed && <span className="font-normal"> (passed)</span>}
            </span>
            <span className="min-w-0">
              <Link to={`/dashboard/career-vault/jobs/${posting.id}`} className={`font-medium hover:underline ${passed ? "" : "text-slate-900"}`}>{posting.roleTitle}</Link>
              <span> · {posting.company.name}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Deadlines as stated by each source. Check the company's page; they can change.</p>
    </section>
  );
}
