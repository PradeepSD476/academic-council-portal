import { useEffect, useMemo, useState } from "react";

// Shared helpers for the Level Up roadmaps list and the chapter reader.

export const LIST_PATH = "/dashboard/level-up";
export const chapterPath = (roadmapSlug, chapterSlug) => `${LIST_PATH}/${roadmapSlug}/${chapterSlug}`;

export const chaptersOf = (roadmap) => roadmap?.sections?.flatMap((s) => s.chapters ?? []) ?? [];
export const domainOf = (roadmap) => (roadmap?.domain || "CS").toUpperCase();

// Chapter durations are free text ("10 mins", "1 hour"); unreadable ones count as 10 minutes.
export function minutes(duration) {
  const n = parseFloat(duration);
  if (!Number.isFinite(n) || n <= 0) return 10;
  return /h(ou)?r/i.test(duration) ? Math.round(n * 60) : Math.round(n);
}

export function totalTime(chapters) {
  const total = chapters.reduce((sum, c) => sum + minutes(c.duration), 0);
  return total >= 60 ? `${Math.round(total / 6) / 10} hr` : `${total} min`;
}

// Chapters the student has marked complete. Progress is kept in this browser only.
const STORAGE_KEY = "acc_completed_chapters";

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function useCompletedChapters() {
  const [ids, setIds] = useState(readSaved);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Storage is unavailable (private mode): progress lasts for this visit only.
    }
  }, [ids]);
  const done = useMemo(() => new Set(ids), [ids]);
  const toggle = (id) => setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  return { done, toggle };
}

// Typography for chapter HTML written in the roadmap editor (headings, lists, code, images).
export const ARTICLE_STYLES =
  "break-words text-[15px] leading-7 text-slate-700 [&>*:first-child]:mt-0 " +
  "[&_h1]:mt-10 [&_h1]:mb-3 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-slate-900 " +
  "[&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-slate-900 " +
  "[&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:text-[17px] [&_h3]:font-semibold [&_h3]:text-slate-900 " +
  "[&_p]:my-4 [&_strong]:font-semibold [&_strong]:text-slate-900 " +
  "[&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1.5 [&_li]:pl-1 " +
  "[&_a]:font-medium [&_a]:text-[var(--color-secondary)] [&_a]:underline [&_a]:underline-offset-2 " +
  "[&_blockquote]:my-6 [&_blockquote]:rounded-r-lg [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--color-secondary)] [&_blockquote]:bg-slate-50 [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:text-slate-600 " +
  "[&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-slate-800 " +
  "[&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-900 [&_pre]:p-4 [&_pre]:text-[13px] [&_pre]:leading-6 [&_pre]:text-slate-100 " +
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-slate-100 " +
  "[&_img]:my-6 [&_img]:max-w-full [&_img]:rounded-lg [&_img]:border [&_img]:border-slate-200 " +
  "[&_hr]:my-10 [&_hr]:border-slate-200 " +
  "[&_table]:my-6 [&_table]:w-full [&_table]:text-sm [&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_td]:border [&_td]:border-slate-200 [&_td]:px-3 [&_td]:py-2";
