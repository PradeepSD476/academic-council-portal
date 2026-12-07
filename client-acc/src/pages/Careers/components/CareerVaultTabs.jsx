import { NavLink } from "react-router-dom";

// Experiences | Jobs & Internships | Companies | Saved, as underlined tabs. On a phone the row
// scrolls sideways rather than wrapping.
const TABS = [
  { to: "/dashboard/career-vault", label: "Experiences", end: true },
  { to: "/dashboard/career-vault/jobs", label: "Jobs & Internships" },
  { to: "/dashboard/career-vault/companies", label: "Companies" },
  { to: "/dashboard/career-vault/saved", label: "Saved" },
];

export default function CareerVaultTabs() {
  return (
    <nav aria-label="Career Vault sections" className="flex gap-5 overflow-x-auto border-b border-slate-200">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `-mb-px shrink-0 whitespace-nowrap border-b-2 pb-2.5 pt-1 text-[13px] transition-colors focus-visible:outline-none focus-visible:text-slate-900 ${isActive
            ? "border-slate-900 font-semibold text-slate-900"
            : "border-transparent font-medium text-slate-500 hover:border-slate-300 hover:text-slate-900"}`}
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
