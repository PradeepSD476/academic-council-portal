import { ArrowUpRight, FileText } from "lucide-react";
import { daysAgo } from "../../Careers/lib/format";
import { fileKind, getResourceShortLabel } from "../resourceTypes";

const KIND_STYLES = {
  PDF: "bg-rose-50 text-rose-700 border-rose-100",
  PPT: "bg-orange-50 text-orange-700 border-orange-100",
  DOC: "bg-blue-50 text-blue-700 border-blue-100",
  XLS: "bg-emerald-50 text-emerald-700 border-emerald-100",
  ZIP: "bg-amber-50 text-amber-700 border-amber-100",
  VIDEO: "bg-violet-50 text-violet-700 border-violet-100",
  IMG: "bg-pink-50 text-pink-700 border-pink-100",
  LINK: "bg-sky-50 text-sky-700 border-sky-100",
  FILE: "bg-slate-50 text-slate-600 border-slate-200",
};

// A list of course files. Each row opens the file in a new tab. `showType` adds the category
// label, for the "All" view.
export default function ResourceList({ resources, showType }) {
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
      {resources.map((resource) => (
        <li key={resource.id}>
          <ResourceRow resource={resource} showType={showType} />
        </li>
      ))}
    </ul>
  );
}

function ResourceRow({ resource, showType }) {
  const kind = fileKind(resource.filePath);
  const content = (
    <>
      <span className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold tracking-wide ${KIND_STYLES[kind]}`}>
        {kind}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-slate-900">{resource.title}</span>
        {resource.description && <span className="block truncate text-xs text-slate-500">{resource.description}</span>}
      </span>
      {showType && (
        <span className="hidden shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
          {getResourceShortLabel(resource.resourceType)}
        </span>
      )}
      <span className="hidden w-24 shrink-0 text-right text-xs text-slate-500 sm:inline">{daysAgo(resource.updatedAt)}</span>
      <ArrowUpRight size={16} className="shrink-0 text-slate-400 group-hover:text-slate-900" aria-hidden="true" />
    </>
  );
  const rowClass = "group flex items-center gap-3 px-4 py-3";

  if (!resource.fileURL) {
    return <div className={`${rowClass} opacity-60`} title="File unavailable">{content}</div>;
  }
  return (
    <a
      href={resource.fileURL}
      target="_blank"
      rel="noopener noreferrer"
      className={`${rowClass} hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none`}
    >
      {content}
    </a>
  );
}

export function ResourceListSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3 px-4 py-3">
          <div className="h-9 w-11 animate-pulse rounded-md bg-slate-100" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
            <div className="h-2.5 w-1/3 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyFiles({ message, hint }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
      <FileText size={28} className="mb-3 text-slate-300" aria-hidden="true" />
      <p className="text-[13px] font-medium text-slate-900">{message}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
