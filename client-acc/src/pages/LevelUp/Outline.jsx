import { Link } from "react-router-dom";
import { CircleCheck } from "lucide-react";
import { chapterPath, chaptersOf, domainOf } from "./levelUp";

// The roadmap's table of contents: progress at the top, then each section's chapters with a
// tick for the ones marked complete and a highlight on the one being read.
export default function Outline({ roadmap, currentId, done }) {
  const chapters = chaptersOf(roadmap);
  const finished = chapters.filter((c) => done.has(c.id)).length;
  const pct = chapters.length ? Math.round((finished / chapters.length) * 100) : 0;
  let number = 0;

  return (
    <nav aria-label="Chapters" className="rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{domainOf(roadmap)} roadmap</p>
        <p className="mt-0.5 text-sm font-semibold leading-snug text-slate-900">{roadmap.title}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div className={`h-full rounded-full transition-all ${pct === 100 ? "bg-emerald-500" : "bg-[var(--color-secondary)]"}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-slate-500">{finished} of {chapters.length} chapters done</p>
      </div>

      <div className="space-y-3 py-3">
        {roadmap.sections?.map((section) => (
          <div key={section.id}>
            <p className="px-4 pb-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">{section.title}</p>
            <ol>
              {section.chapters?.map((chapter) => {
                number += 1;
                const current = chapter.id === currentId;
                const isDone = done.has(chapter.id);
                return (
                  <li key={chapter.id}>
                    <Link
                      to={chapterPath(roadmap.slug, chapter.slug)}
                      aria-current={current ? "page" : undefined}
                      className={`flex items-start gap-2.5 px-4 py-1.5 text-[13px] leading-snug transition-colors ${
                        current
                          ? "bg-slate-50 font-medium text-slate-900 shadow-[inset_2px_0_0_var(--color-secondary)]"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      {isDone ? (
                        <CircleCheck size={16} className="mt-px shrink-0 text-emerald-600" aria-label="Done" />
                      ) : (
                        <span className={`mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] font-semibold ${current ? "border-[var(--color-secondary)] text-[var(--color-secondary)]" : "border-slate-300 text-slate-400"}`} aria-hidden="true">
                          {number}
                        </span>
                      )}
                      <span className="min-w-0 break-words">{chapter.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </nav>
  );
}
