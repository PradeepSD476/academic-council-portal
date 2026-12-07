import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, CircleCheck, Clock, ListTree } from "lucide-react";
import toast from "react-hot-toast";
import { roadmapApi } from "../../api/roadmapApi";
import Outline from "./Outline";
import { ARTICLE_STYLES, LIST_PATH, chapterPath, chaptersOf, minutes, useCompletedChapters } from "./levelUp";

// One chapter of a roadmap, read like documentation: the article on the left and the roadmap's
// chapter list on the right (a collapsible "Contents" panel on small screens).
export default function ChapterPage() {
  const { roadmapSlug, chapterSlug } = useParams();
  const [roadmap, setRoadmap] = useState(null);
  const [status, setStatus] = useState("loading");
  const [showContents, setShowContents] = useState(false);
  const { done, toggle } = useCompletedChapters();
  const topRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    roadmapApi.getRoadmapBySlug(roadmapSlug)
      .then((res) => { if (alive) { setRoadmap(res?.data ?? null); setStatus(res?.data ? "ready" : "missing"); } })
      .catch((err) => { if (alive) setStatus(err.response?.status === 404 ? "missing" : "error"); });
    return () => { alive = false; };
  }, [roadmapSlug]);

  const chapters = chaptersOf(roadmap);
  const index = chapters.findIndex((c) => c.slug === chapterSlug);
  const chapter = chapters[index];

  // Start each chapter at the top and close the mobile contents panel.
  useEffect(() => {
    setShowContents(false);
    topRef.current?.scrollIntoView({ block: "start" });
  }, [chapter?.id]);

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-6xl space-y-5" aria-hidden="true">
        <div className="h-4 w-64 animate-pulse rounded bg-slate-100" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="h-[32rem] animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="hidden h-80 animate-pulse rounded-xl border border-slate-200 bg-white lg:block" />
        </div>
      </div>
    );
  }
  if (status !== "ready") {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center">
        <p className="text-[15px] font-semibold text-slate-900">{status === "missing" ? "Roadmap not found" : "Couldn't load this roadmap"}</p>
        <p className="mt-1 text-[13px] text-slate-500">{status === "missing" ? "It may have been removed or unpublished." : "Check your connection and try again."}</p>
        <Link to={LIST_PATH} className="mt-4 inline-block text-[13px] font-semibold text-[var(--color-secondary)] hover:underline">Back to Level Up</Link>
      </div>
    );
  }
  // An unknown chapter (or the "overview" link) opens the first chapter instead.
  if (!chapter && chapters.length > 0) return <Navigate to={chapterPath(roadmap.slug, chapters[0].slug)} replace />;

  const section = roadmap.sections?.find((s) => s.chapters?.some((c) => c.id === chapter?.id));
  const prev = chapters[index - 1];
  const next = chapters[index + 1];
  const isDone = chapter ? done.has(chapter.id) : false;

  const markComplete = () => {
    toggle(chapter.id);
    toast.success(isDone ? "Marked as not done." : "Chapter completed.");
  };

  return (
    <div ref={topRef} className="mx-auto max-w-6xl scroll-mt-6 space-y-5">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px] text-slate-500">
        <Link to={LIST_PATH} className="shrink-0 hover:text-slate-900">Level Up</Link>
        <ChevronRight size={14} className="shrink-0" aria-hidden="true" />
        <span className="truncate text-slate-800" aria-current="page">{roadmap.title}</span>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-4">
          <button
            type="button"
            onClick={() => setShowContents((v) => !v)}
            aria-expanded={showContents}
            className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer lg:hidden"
          >
            <span className="inline-flex items-center gap-2"><ListTree size={15} aria-hidden="true" /> Contents</span>
            <ChevronDown size={15} className={`transition-transform ${showContents ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {showContents && <div className="lg:hidden"><Outline roadmap={roadmap} currentId={chapter?.id} done={done} /></div>}

          {chapter ? (
            <article className="rounded-xl border border-slate-200 bg-white">
              <header className="border-b border-slate-100 p-5 sm:px-10 sm:pt-9 sm:pb-7">
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500">
                  <span>Chapter {index + 1} of {chapters.length}</span>
                  {section && <><span aria-hidden="true">·</span><span>{section.title}</span></>}
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden="true" /> {minutes(chapter.duration)} min read</span>
                </p>
                <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">{chapter.title}</h1>
                {isDone && (
                  <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                    <CircleCheck size={12} aria-hidden="true" /> Completed
                  </p>
                )}
              </header>

              {chapter.content?.trim() ? (
                <div className={`p-5 sm:px-10 sm:py-8 ${ARTICLE_STYLES}`} dangerouslySetInnerHTML={{ __html: chapter.content }} />
              ) : (
                <p className="p-5 text-sm italic text-slate-400 sm:px-10 sm:py-8">This chapter has no content yet.</p>
              )}

              <footer className="space-y-5 border-t border-slate-100 p-5 sm:px-10 sm:py-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] text-slate-500">{isDone ? "You've finished this chapter." : "Done reading? Mark it to track your progress."}</p>
                  <button
                    type="button"
                    onClick={markComplete}
                    aria-pressed={isDone}
                    className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                      isDone
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-[var(--color-secondary)] text-white hover:opacity-90"
                    }`}
                  >
                    <Check size={15} aria-hidden="true" /> {isDone ? "Completed" : "Mark as complete"}
                  </button>
                </div>
                {(prev || next) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {prev ? <PagerLink chapter={prev} roadmapSlug={roadmap.slug} direction="prev" /> : <span className="hidden sm:block" />}
                    {next && <PagerLink chapter={next} roadmapSlug={roadmap.slug} direction="next" />}
                  </div>
                )}
              </footer>
            </article>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
              <p className="text-[15px] font-semibold text-slate-900">No chapters yet</p>
              <p className="mt-1 text-[13px] text-slate-500">{roadmap.description || "Chapters for this roadmap are on their way."}</p>
            </div>
          )}
        </div>

        <aside className="hidden lg:sticky lg:top-4 lg:block lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain">
          <Outline roadmap={roadmap} currentId={chapter?.id} done={done} />
        </aside>
      </div>
    </div>
  );
}

function PagerLink({ chapter, roadmapSlug, direction }) {
  const isNext = direction === "next";
  return (
    <Link
      to={chapterPath(roadmapSlug, chapter.slug)}
      className={`group flex flex-col gap-0.5 rounded-lg border border-slate-200 px-4 py-3 transition-colors hover:border-[var(--color-secondary)] ${isNext ? "items-end text-right sm:col-start-2" : ""}`}
    >
      <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        {!isNext && <ArrowLeft size={12} aria-hidden="true" />} {isNext ? "Next" : "Previous"} {isNext && <ArrowRight size={12} aria-hidden="true" />}
      </span>
      <span className="text-[13px] font-semibold text-slate-900 group-hover:text-[var(--color-secondary)]">{chapter.title}</span>
    </Link>
  );
}
