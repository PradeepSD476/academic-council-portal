import { Download, ExternalLink, Eye, FileText } from "lucide-react";
import UserLink from "../../../components/profile/UserLink";
import { FILE_KIND_STYLES } from "../../../lib/fileKind";
import { researchVaultApi } from "../../../api/researchVaultApi";
import AreaTags from "../components/AreaTags";
import { useResourceCounters } from "./useResourceCounters";
import { TAG } from "../components/ui";
import { FORMAT_LABELS, authorLabel, resourceCategoryLabel, resourceFormat, shortDate } from "../researchVault";

const KIND = { pdf: "PDF", docx: "DOC", pptx: "PPT", file: "FILE", link: "LINK" };
const ACTION = "relative z-10 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50";
const ACTION_LARGE = "inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50";

// The coloured file-type tile used in resource rows and the resource dialog.
export function FormatTile({ format, className = "h-10 w-10 text-[10px]" }) {
  const kind = KIND[format] || "FILE";
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-lg border font-bold tracking-wide ${FILE_KIND_STYLES[kind]} ${className}`}>
      {kind}
    </span>
  );
}

// Open / view / download links for a resource. `onView` and `onDownload` bump the counters.
export function ResourceActions({ resource, onView, onDownload, large = false }) {
  const format = resourceFormat(resource);
  const download = researchVaultApi.getResourceDownloadUrl(resource.id);
  const viewPdf = resource.fileURL || researchVaultApi.getResourceDownloadUrl(resource.id, true);
  const base = large ? ACTION_LARGE : ACTION;
  const primary = large ? "inline-flex items-center gap-1.5 rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90" : base;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {resource.url && (
        <a href={resource.url} target="_blank" rel="noopener noreferrer nofollow" onClick={onView} className={primary}>
          <ExternalLink size={14} aria-hidden="true" /> Open link
        </a>
      )}
      {resource.filePath && format === "pdf" && (
        <a href={viewPdf} target="_blank" rel="noreferrer" onClick={onView} className={resource.url ? base : primary}>
          <FileText size={14} aria-hidden="true" /> View PDF
        </a>
      )}
      {resource.filePath && (
        <a href={format === "pdf" ? download : resource.fileURL || download} download onClick={onDownload} className={base}>
          <Download size={14} aria-hidden="true" /> Download
        </a>
      )}
      {!resource.url && !resource.filePath && <span className="text-xs text-slate-400">Not available</span>}
    </div>
  );
}

// One resource: file-type tile, title (opens the details), description, tags, author and counts,
// with open/download buttons on the right.
export default function ResourceRow({ resource, areas, follows, onSelect }) {
  const counters = useResourceCounters(resource);
  const format = resourceFormat(resource);

  return (
    <li className="relative flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 gap-3">
        <FormatTile format={format} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-semibold leading-snug text-slate-900">
            <button type="button" onClick={() => onSelect(resource)} className="text-left after:absolute after:inset-0 hover:text-[var(--color-secondary)] focus-visible:outline-none focus-visible:underline cursor-pointer">
              {resource.title}
            </button>
          </h3>
          {resource.description && <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{resource.description}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className={`${TAG} bg-slate-100 text-slate-700`}>{resourceCategoryLabel(resource.resourceType)}</span>
            {resource.filePath && resource.url && <span className={`${TAG} bg-slate-100 text-slate-600`}>{FORMAT_LABELS[format]} + link</span>}
            <AreaTags areas={resource.researchAreas} allAreas={areas} followedAreaIds={follows.areaIds} onFollow={follows.follow} />
            {resource.customArea && <span title="Waiting for admin review" className={`${TAG} border border-dashed border-slate-300 text-slate-500`}>{resource.customArea.name}</span>}
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {resource.uploadedBy?.displayName && <UserLink userId={resource.uploadedBy?.id} className="relative z-10">{authorLabel(resource.uploadedBy)}</UserLink>}
            {resource.createdAt && <time dateTime={resource.createdAt}>{shortDate(resource.createdAt)}</time>}
            <span className="inline-flex items-center gap-1" title="Views"><Eye size={13} aria-hidden="true" /> {counters.views}</span>
            {resource.filePath && <span className="inline-flex items-center gap-1" title="Downloads"><Download size={13} aria-hidden="true" /> {counters.downloads}</span>}
          </p>
        </div>
      </div>
      <div className="pl-[52px] sm:pl-0">
        <ResourceActions resource={resource} onView={counters.onView} onDownload={counters.onDownload} />
      </div>
    </li>
  );
}
