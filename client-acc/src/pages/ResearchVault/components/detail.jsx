import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { SECTION_TITLE } from "./ui";

// Pieces shared by the Research Vault detail pages (position, faculty, experience, question).

export function Breadcrumb({ trail, current }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px] text-slate-500">
      {trail.map((step) => (
        <span key={step.label} className="flex shrink-0 items-center gap-1.5">
          <Link to={step.to} className="hover:text-slate-900">{step.label}</Link>
          <ChevronRight size={14} aria-hidden="true" />
        </span>
      ))}
      <span className="truncate text-slate-800" aria-current="page">{current}</span>
    </nav>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-4" aria-hidden="true">
      <div className="h-4 w-56 animate-pulse rounded bg-slate-100" />
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}

export function DetailMissing({ what, missing, backTo, backLabel }) {
  return (
    <div className="mx-auto max-w-4xl py-16 text-center">
      <p className="text-[15px] font-semibold text-slate-900">{missing ? `This ${what} wasn't found` : `Couldn't load this ${what}`}</p>
      <p className="mt-1 text-[13px] text-slate-500">{missing ? "It may have been removed or is no longer listed." : "Check your connection and try again."}</p>
      <Link to={backTo} className="mt-4 inline-block text-[13px] font-semibold text-[var(--color-secondary)] hover:underline">{backLabel}</Link>
    </div>
  );
}

export function Section({ id, title, action, children }) {
  return (
    <section aria-labelledby={id} className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className={SECTION_TITLE}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Fact({ icon, label, children }) {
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

export const Muted = ({ children }) => <span className="text-slate-500">{children}</span>;
