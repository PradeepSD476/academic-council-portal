import { Clock } from "lucide-react";
import { daysAgo, freshness } from "../lib/format";

const DOTS = { fresh: "bg-emerald-500", ok: "bg-slate-300", stale: "bg-amber-500" };
const PILLS = { fresh: "bg-emerald-50 text-emerald-700", ok: "bg-slate-100 text-slate-600", stale: "bg-amber-50 text-amber-700" };

// Only observed facts: when the posting was first seen and last confirmed live. No countdowns.
// `pill` is the short form for list cards ("Seen 3 days ago"); the full line is its tooltip.
export default function FreshnessLine({ posting, pill = false }) {
  const { text, tone } = freshness(posting);
  if (pill) {
    return (
      <span title={text} className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${PILLS[tone]}`}>
        <Clock size={12} className="shrink-0" aria-hidden="true" />
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">Seen {daysAgo(posting.firstSeenAt)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
      <Clock size={13} className="shrink-0" aria-hidden="true" />
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOTS[tone]}`} aria-hidden="true" />
      {text}
    </span>
  );
}
