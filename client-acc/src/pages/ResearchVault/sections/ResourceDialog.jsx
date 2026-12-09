import { Download, Eye } from "lucide-react";
import UserLink from "../../../components/profile/UserLink";
import AreaTags from "../components/AreaTags";
import { Dialog } from "../components/Dialog";
import { StatusTag } from "../components/common";
import { TAG } from "../components/ui";
import { FORMAT_LABELS, authorLabel, resourceCategoryLabel, resourceFormat, shortDate } from "../researchVault";
import { FormatTile, ResourceActions } from "./ResourceRow";
import { useResourceCounters } from "./useResourceCounters";

// Everything about one resource: what it is, who shared it, its full text and the open/download
// buttons.
export default function ResourceDialog({ resource, areas, follows, onClose }) {
  const counters = useResourceCounters(resource);
  const format = resourceFormat(resource);

  return (
    <Dialog wide title={resource.title} onClose={onClose} labelId="resource-dialog-title">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <FormatTile format={format} className="h-12 w-12 text-[11px]" />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`${TAG} bg-slate-100 text-slate-700`}>{resourceCategoryLabel(resource.resourceType)}</span>
              <span className={`${TAG} bg-slate-100 text-slate-600`}>{resource.filePath && resource.url ? `${FORMAT_LABELS[format]} + link` : FORMAT_LABELS[format]}</span>
              {resource.status && resource.status !== "APPROVED" && <StatusTag status={resource.status} />}
            </div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {resource.uploadedBy?.displayName && <span>Shared by <UserLink userId={resource.uploadedBy?.id} className="font-medium text-slate-700">{authorLabel(resource.uploadedBy)}</UserLink></span>}
              {resource.createdAt && <time dateTime={resource.createdAt}>{shortDate(resource.createdAt)}</time>}
              <span className="inline-flex items-center gap-1"><Eye size={13} aria-hidden="true" /> {counters.views} views</span>
              {resource.filePath && <span className="inline-flex items-center gap-1"><Download size={13} aria-hidden="true" /> {counters.downloads} downloads</span>}
            </p>
          </div>
        </div>

        {resource.description && (
          <section className="space-y-1">
            <h3 className="text-[11px] font-medium uppercase tracking-wide text-slate-500">About</h3>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{resource.description}</p>
          </section>
        )}

        {resource.content && (
          <section className="space-y-1">
            <h3 className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Guide</h3>
            <div className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">{resource.content}</div>
          </section>
        )}

        {(resource.researchAreas?.length > 0 || resource.customArea) && (
          <section className="space-y-1.5">
            <h3 className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Research areas</h3>
            <div className="flex flex-wrap gap-1.5">
              <AreaTags areas={resource.researchAreas} allAreas={areas} followedAreaIds={follows.areaIds} onFollow={follows.follow} />
              {resource.customArea && <span title="Waiting for admin review" className={`${TAG} border border-dashed border-slate-300 text-slate-500`}>{resource.customArea.name}</span>}
            </div>
          </section>
        )}

        <div className="border-t border-slate-100 pt-4">
          <ResourceActions large resource={resource} onView={counters.onView} onDownload={counters.onDownload} />
        </div>
      </div>
    </Dialog>
  );
}
