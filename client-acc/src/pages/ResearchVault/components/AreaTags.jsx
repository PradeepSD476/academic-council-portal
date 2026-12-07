import { Check, Plus } from "lucide-react";
import { normalizeAreas } from "../researchVault";
import { TAG } from "./ui";

// Research-area tags. With onFollow each tag is a button that follows (or unfollows) the area;
// followed areas show a tick. Tags sit above stretched card links (relative z-10).
export default function AreaTags({ areas, allAreas = [], followedAreaIds, onFollow, className = "" }) {
  const list = normalizeAreas(areas, allAreas);
  if (list.length === 0) return null;

  const isFollowed = (area) =>
    Boolean(followedAreaIds) &&
    [...followedAreaIds].some((id) => String(id) === String(area.id) || String(id).toLowerCase() === area.name.toLowerCase());

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {list.map((area) => {
        if (!onFollow) return <span key={area.id ?? area.name} className={`${TAG} bg-slate-100 text-slate-600`}>{area.name}</span>;
        const followed = isFollowed(area);
        return (
          <button
            key={area.id ?? area.name}
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onFollow("area", area.id || area.name, area.name); }}
            aria-pressed={followed}
            title={followed ? `Following ${area.name}. Click to unfollow.` : `Follow ${area.name}`}
            className={`group relative z-10 ${TAG} cursor-pointer transition-colors ${
              followed ? "bg-sky-50 text-sky-700 hover:bg-sky-100" : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
            }`}
          >
            {followed ? <Check size={11} aria-hidden="true" /> : <Plus size={11} className="opacity-50 group-hover:opacity-100" aria-hidden="true" />}
            {area.name}
          </button>
        );
      })}
    </div>
  );
}
