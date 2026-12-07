import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, BriefcaseBusiness, CalendarDays, ChevronRight, SearchX } from "lucide-react";
import { researchVaultApi } from "../../../api/researchVaultApi";
import EmptyState from "../../Careers/components/EmptyState";
import AreaTags from "../components/AreaTags";
import FacultyAvatar from "../components/FacultyAvatar";
import { ListSkeleton, SearchBox } from "../components/common";
import { ICON_BUTTON, SELECT, TAG, chip } from "../components/ui";
import { POSITION_SORTS, POSITION_TYPES, deadlineTag, isOpenPosition, normalizeAreas, positionPath, positionTypeLabel, shortDate } from "../researchVault";
import { useVaultList } from "../useVaultList";

// Research positions posted by faculty, job-board style. Closed positions and the "Saved" view
// are filtered here in the browser, so toggling them is instant.
export default function PositionsSection({ vault }) {
  const { areas, departments, follows } = vault;
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [type, setType] = useState("");
  const [areaId, setAreaId] = useState("");
  const [sort, setSort] = useState("deadline");
  const [showClosed, setShowClosed] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);

  const list = useVaultList(
    () => researchVaultApi.getPositions({
      search,
      department,
      areaId: areaId === "other" ? undefined : areaId || undefined,
      positionType: type || undefined,
      sort,
      includeClosed: "true",
    }),
    [search, department, areaId, type, sort],
  );

  const shown = useMemo(() => {
    let rows = showClosed ? list.items : list.items.filter(isOpenPosition);
    if (savedOnly) rows = rows.filter((p) => follows.savedIds.has(p.id));
    // "Other": positions tagged only with areas outside the standard list.
    if (areaId === "other") {
      const known = new Set(areas.map((a) => a.name?.toLowerCase()));
      rows = rows.filter((p) => !normalizeAreas(p.researchAreas).some((a) => known.has(a.name.toLowerCase())));
    }
    return rows;
  }, [list.items, showClosed, savedOnly, follows.savedIds, areaId, areas]);

  let body;
  if (list.loading && list.items.length === 0) body = <ListSkeleton rows={3} className="h-36" />;
  else if (list.error) body = <EmptyState icon={SearchX} title="Positions could not be loaded." detail={list.error} action="Retry" onAction={list.reload} />;
  else if (shown.length === 0) {
    body = savedOnly
      ? <EmptyState icon={Bookmark} title="No saved positions yet." detail="Tap the bookmark on any position to keep it here." action="Show all positions" onAction={() => setSavedOnly(false)} />
      : <EmptyState icon={BriefcaseBusiness} title={showClosed ? "No positions match these filters." : "No open positions right now."} detail="New openings from faculty will appear here." action={showClosed ? undefined : "Include closed positions"} onAction={() => setShowClosed(true)} />;
  } else {
    body = (
      <ul className={`space-y-3 transition-opacity ${list.loading ? "opacity-60" : ""}`}>
        {shown.map((p) => <li key={p.id}><PositionCard position={p} saved={follows.savedIds.has(p.id)} onSave={() => follows.toggleSaved(p.id)} /></li>)}
      </ul>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchBox value={search} onChange={setSearch} placeholder="Search positions" className="flex-1" />
        <input list="vault-departments-pos" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Any department" aria-label="Department" className={`${SELECT} sm:w-44`} />
        <datalist id="vault-departments-pos">{departments.map((d) => <option key={d} value={d} />)}</datalist>
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Position type" className={`${SELECT} sm:w-40`}>
          {POSITION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select value={areaId} onChange={(e) => setAreaId(e.target.value)} aria-label="Research area" className={`${SELECT} sm:w-44`}>
          <option value="">All research areas</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          <option value="other">Other</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly((v) => !v)} className={chip(savedOnly)}>
          <Bookmark size={13} aria-hidden="true" /> Saved <span className="opacity-60">{follows.savedIds.size}</span>
        </button>
        <button type="button" aria-pressed={showClosed} onClick={() => setShowClosed((v) => !v)} className={chip(showClosed)}>
          Include closed
        </button>
        <div className="ml-auto flex items-center gap-3">
          {!list.loading && <span className="text-[13px] text-slate-500">{shown.length} position{shown.length === 1 ? "" : "s"}</span>}
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className={SELECT}>
            {POSITION_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {body}
    </div>
  );
}

// One position: the faculty member's photo, title and who posted it, a short description,
// tags, and the deadline. The whole card opens the position (the title link is stretched).
function PositionCard({ position: p, saved, onSave }) {
  const open = isOpenPosition(p);
  const urgency = deadlineTag(p.deadline);
  return (
    <article className={`relative rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[var(--color-secondary)] ${open ? "" : "opacity-70"}`}>
      <div className="flex items-start gap-3">
        <FacultyAvatar name={p.faculty?.name} photoUrl={p.faculty?.photoUrl} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold leading-snug text-slate-900">
            <Link to={positionPath(p.id)} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">{p.title}</Link>
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">{[p.faculty?.name, p.faculty?.department].filter(Boolean).join(" · ")}</p>
        </div>
        <button
          type="button"
          onClick={onSave}
          aria-pressed={saved}
          aria-label={saved ? "Remove from saved" : "Save position"}
          title={saved ? "Remove from saved" : "Save"}
          className={`${ICON_BUTTON} ${saved ? "text-[var(--color-secondary)]" : ""}`}
        >
          <Bookmark size={16} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>

      {p.description && <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{p.description}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {p.positionType && <span className={`${TAG} bg-slate-100 text-slate-700`}>{positionTypeLabel(p.positionType)}</span>}
        {!open && <span className={`${TAG} bg-slate-100 text-slate-500`}>Closed</span>}
        {open && urgency && <span className={`${TAG} ${urgency.tone}`}>{urgency.label}</span>}
        <AreaTags areas={p.researchAreas} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <CalendarDays size={13} aria-hidden="true" /> {p.deadline ? `Apply by ${shortDate(p.deadline)}` : "No fixed deadline"}
        </span>
        <span className="inline-flex items-center gap-0.5 font-medium text-[var(--color-secondary)]">Details <ChevronRight size={14} aria-hidden="true" /></span>
      </div>
    </article>
  );
}
