import { ExternalLink } from "lucide-react";
import { daysAgo, safeHref } from "../lib/format";

const KIND_LABELS = {
  GREENHOUSE: "Company job board",
  LEVER: "Company job board",
  ASHBY: "Company job board",
  SMARTRECRUITERS: "Company job board",
  WORKABLE: "Company job board",
  MANUAL: "Added by ACC",
  STUDENT_LINK: "Shared by a student",
};

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

// Every place this posting was seen, with when. Links open in a new tab and never send a referrer.
export default function SourceLinks({ observations }) {
  return (
    <section aria-labelledby="sources-title" className="space-y-2">
      <h2 id="sources-title" className="text-[15px] font-semibold text-slate-900">Where this was found</h2>
      <ul className="space-y-2.5">
        {observations.map((o) => (
          <li key={`${o.url}-${o.firstSeenAt}`} className="text-[13px]">
            {safeHref(o.url) ? (
              <a
                href={safeHref(o.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--color-secondary)] hover:underline break-all"
              >
                {hostOf(o.url)} <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <span className="font-semibold text-slate-600 break-all">{o.url}</span>
            )}
            <p className="mt-0.5 text-xs text-slate-500">
              {KIND_LABELS[o.sourceKind] ?? o.sourceName} · first seen {daysAgo(o.firstSeenAt)}
              {o.isLive ? ` · last seen ${daysAgo(o.lastSeenAt)}` : " · no longer listed there"}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
