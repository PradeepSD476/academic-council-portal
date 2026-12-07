import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Clock, Compass, Layers, Search, SearchX } from "lucide-react";
import { roadmapApi } from "../../api/roadmapApi";
import EmptyState from "../Careers/components/EmptyState";
import PageTitle from "../Careers/components/PageTitle";
import { chapterPath, chaptersOf, domainOf, totalTime, useCompletedChapters } from "./levelUp";

const chip = (active) =>
  `shrink-0 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
    active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
  }`;

// All Level Up roadmaps as cards, filtered by track and a search box.
export default function RoadmapsPage() {
  const [roadmaps, setRoadmaps] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("ALL");
  const { done } = useCompletedChapters();

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    roadmapApi.getAllRoadmaps()
      .then((res) => { if (alive) { setRoadmaps(res?.data ?? []); setStatus("ready"); } })
      .catch(() => { if (alive) setStatus("error"); });
    return () => { alive = false; };
  }, [attempt]);

  const domains = [...new Set(roadmaps.map(domainOf))];
  const counts = Object.fromEntries(domains.map((d) => [d, roadmaps.filter((r) => domainOf(r) === d).length]));
  const q = query.trim().toLowerCase();
  const shown = roadmaps.filter((r) =>
    (domain === "ALL" || domainOf(r) === domain) &&
    (!q || r.title.toLowerCase().includes(q) || (r.description ?? "").toLowerCase().includes(q)),
  );

  let body;
  if (status === "loading") {
    body = (
      <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />)}
      </div>
    );
  } else if (status === "error") {
    body = <EmptyState icon={SearchX} title="Roadmaps could not be loaded." detail="Check your connection and try again." action="Retry" onAction={() => setAttempt((n) => n + 1)} />;
  } else if (roadmaps.length === 0) {
    body = <EmptyState icon={Compass} title="No roadmaps yet." detail="The Academic Council will add learning paths here soon." />;
  } else if (shown.length === 0) {
    body = <EmptyState icon={SearchX} title="No roadmap matches your search." detail="Try another track or clear the search." action="Clear filters" onAction={() => { setQuery(""); setDomain("ALL"); }} />;
  } else {
    body = (
      <ul className="grid gap-4 sm:grid-cols-2">
        {shown.map((r) => <li key={r.id}><RoadmapCard roadmap={r} done={done} /></li>)}
      </ul>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageTitle title="Level Up" subtitle="Step-by-step learning paths put together by seniors and the Academic Council." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none" role="group" aria-label="Track">
          <button type="button" aria-pressed={domain === "ALL"} onClick={() => setDomain("ALL")} className={chip(domain === "ALL")}>
            All <span className="opacity-60">{roadmaps.length || ""}</span>
          </button>
          {domains.map((d) => (
            <button key={d} type="button" aria-pressed={domain === d} onClick={() => setDomain(d)} className={chip(domain === d)}>
              {d} <span className="opacity-60">{counts[d]}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roadmaps"
            aria-label="Search roadmaps"
            className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)]"
          />
        </div>
      </div>

      {body}
    </div>
  );
}

// One roadmap: track, title, size, and the student's progress. The whole card opens the next
// chapter to read (the first unfinished one).
function RoadmapCard({ roadmap, done }) {
  const chapters = chaptersOf(roadmap);
  const finished = chapters.filter((c) => done.has(c.id)).length;
  const next = chapters.find((c) => !done.has(c.id));
  const target = next ?? chapters[0];
  const pct = chapters.length ? Math.round((finished / chapters.length) * 100) : 0;
  const complete = chapters.length > 0 && finished === chapters.length;
  const action = chapters.length === 0 ? "Overview" : complete ? "Review" : finished > 0 ? "Continue" : "Start";

  return (
    <article className="relative flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[var(--color-secondary)]">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{domainOf(roadmap)}</span>
        {roadmap.isPublished === false && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">Draft</span>}
        {complete && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Completed</span>}
      </div>

      <h2 className="mt-3 text-[15px] font-semibold leading-snug text-slate-900">
        <Link to={chapterPath(roadmap.slug, target?.slug ?? "overview")} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
          {roadmap.title}
        </Link>
      </h2>
      <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
        {roadmap.description || "A structured set of chapters to work through at your own pace."}
      </p>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1"><Layers size={13} aria-hidden="true" /> {roadmap.sections?.length ?? 0} sections</span>
        <span className="inline-flex items-center gap-1"><BookOpen size={13} aria-hidden="true" /> {chapters.length} chapters</span>
        {chapters.length > 0 && <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" /> {totalTime(chapters)}</span>}
      </p>

      <div className="mt-auto pt-5">
        {chapters.length > 0 && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{finished} of {chapters.length} done</span>
              <span className="font-medium text-slate-700">{pct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${roadmap.title} progress`}>
              <div className={`h-full rounded-full transition-all ${complete ? "bg-emerald-500" : "bg-[var(--color-secondary)]"}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <span className="min-w-0 truncate text-slate-500">
            {next && finished > 0 ? <>Up next: <span className="text-slate-700">{next.title}</span></> : chapters.length === 0 ? "Chapters coming soon" : ""}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--color-secondary)]">
            {action} <ArrowRight size={13} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
