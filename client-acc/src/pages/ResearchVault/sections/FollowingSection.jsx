import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, BookOpen, BriefcaseBusiness, CircleHelp, FileText, Rss, UserRoundPlus, X } from "lucide-react";
import { researchVaultApi } from "../../../api/researchVaultApi";
import EmptyState from "../../Careers/components/EmptyState";
import FacultyAvatar from "../components/FacultyAvatar";
import { ListSkeleton } from "../components/common";
import { CARD, TAG } from "../components/ui";
import { experiencePath, facultyPath, positionPath, positionTypeLabel, sectionPath, shortDate, timeAgo } from "../researchVault";
import { useVaultList } from "../useVaultList";

const KINDS = {
  OPENING: { label: "Open position", icon: BriefcaseBusiness, tone: "bg-emerald-50 text-emerald-700" },
  EXPERIENCE: { label: "Experience", icon: BookOpen, tone: "bg-violet-50 text-violet-700" },
  QUESTION: { label: "Question", icon: CircleHelp, tone: "bg-amber-50 text-amber-700" },
  PUBLICATION: { label: "Publications", icon: FileText, tone: "bg-sky-50 text-sky-700" },
};
const RESOURCE_KIND = { label: "Resource", icon: Bookmark, tone: "bg-slate-100 text-slate-700" };

// Where an update should open: its own page where one exists.
function updateLink(update) {
  if (update.type === "EXPERIENCE" && update.numericId) return experiencePath(update.numericId);
  if (update.type === "PUBLICATION" && update.numericId) return facultyPath(update.numericId);
  if (update.type === "OPENING" && update.numericId) return positionPath(update.numericId);
  return update.url || sectionPath("resources");
}

const toggle = (list, id) => (list.some((x) => String(x) === String(id)) ? list.filter((x) => String(x) !== String(id)) : [...list, id]);

// A feed of new positions, experiences, questions and publications from the faculty and areas
// the student follows, plus their saved positions. Clicking a followed faculty member or area
// narrows the feed to them.
export default function FollowingSection({ vault }) {
  const { areas, facultyOptions, follows } = vault;
  const [facultyFilter, setFacultyFilter] = useState([]);
  const [areaFilter, setAreaFilter] = useState([]);
  const [saved, setSaved] = useState(() => new Map());

  const followedFaculty = [...follows.facultyIds];
  const followedAreas = [...follows.areaIds];
  const followsKey = `${followedFaculty.join(",")}|${followedAreas.join(",")}`;

  const feed = useVaultList(
    () => researchVaultApi.getFollowingUpdates({
      ...(facultyFilter.length ? { facultyIds: facultyFilter.join(",") } : {}),
      ...(areaFilter.length ? { areaIds: areaFilter.join(",") } : {}),
      followedFacultyIds: followedFaculty.join(","),
      followedAreaIds: followedAreas.join(","),
    }),
    [facultyFilter.join(","), areaFilter.join(","), followsKey],
  );

  // Details for saved positions, fetched once each (a failed lookup is remembered as null).
  useEffect(() => {
    const wanted = [...follows.savedIds].filter((id) => !saved.has(id));
    if (wanted.length === 0) return undefined;
    let alive = true;
    Promise.all(wanted.map((id) => researchVaultApi.getPositionById(id).then((r) => [id, r.data?.data || null]).catch(() => [id, null])))
      .then((pairs) => { if (alive) setSaved((prev) => new Map([...prev, ...pairs])); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `saved` is a cache; depending on it would refetch as it fills
  }, [follows.savedIds]);

  if (!follows.ready) return <ListSkeleton rows={3} className="h-24" />;
  const nothingFollowed = follows.facultyIds.size === 0 && follows.areaIds.size === 0 && follows.savedIds.size === 0;
  if (nothingFollowed) {
    return (
      <EmptyState
        icon={UserRoundPlus}
        title="You're not following anything yet."
        detail="Follow faculty or research areas, or save a position, and their updates will collect here."
      />
    );
  }

  const facultyName = (id) => facultyOptions.find((f) => String(f.id) === String(id))?.name ?? "Faculty";
  const areaName = (id) => areas.find((a) => String(a.id) === String(id))?.name ?? String(id);
  const filtering = facultyFilter.length + areaFilter.length > 0;

  let body;
  if (feed.loading && feed.items.length === 0) body = <ListSkeleton rows={4} className="h-24" />;
  else if (feed.error) body = <EmptyState icon={Rss} title="Updates could not be loaded." detail={feed.error} action="Retry" onAction={feed.reload} />;
  else if (feed.items.length === 0) {
    body = <EmptyState icon={Rss} title={filtering ? "No updates match these filters." : "No recent activity yet."} detail={filtering ? "Remove a filter to see more." : "New positions, experiences and questions will show up here."} action={filtering ? "Clear filters" : undefined} onAction={() => { setFacultyFilter([]); setAreaFilter([]); }} />;
  } else {
    body = (
      <ul className={`border-t border-slate-200 transition-opacity ${feed.loading ? "opacity-60" : ""}`}>
        {feed.items.map((u, i) => {
          const kind = KINDS[u.type] || RESOURCE_KIND;
          const Icon = kind.icon;
          return (
            <li key={u.id || i} className="flex gap-3 border-b border-slate-200 py-4">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${kind.tone}`} aria-hidden="true"><Icon size={15} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{kind.label}</span>
                  {u.source && <> · {u.source}</>}
                  {u.createdAt && <> · <time dateTime={u.createdAt}>{timeAgo(u.createdAt)}</time></>}
                </p>
                <h3 className="mt-0.5 text-[14px] font-semibold leading-snug text-slate-900">
                  <Link to={updateLink(u)} className="hover:text-[var(--color-secondary)]">{u.title || "Research update"}</Link>
                </h3>
                {u.detail && <p className="mt-1 line-clamp-2 whitespace-pre-line text-[13px] leading-relaxed text-slate-600">{u.detail}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold text-slate-900">Recent activity</h2>
          {facultyFilter.map((id) => (
            <FilterPill key={`f${id}`} label={facultyName(id)} onRemove={() => setFacultyFilter((l) => toggle(l, id))} />
          ))}
          {areaFilter.map((id) => (
            <FilterPill key={`a${id}`} label={areaName(id)} onRemove={() => setAreaFilter((l) => toggle(l, id))} />
          ))}
          {filtering && (
            <button type="button" onClick={() => { setFacultyFilter([]); setAreaFilter([]); }} className="text-xs font-medium text-[var(--color-secondary)] hover:underline cursor-pointer">Clear all</button>
          )}
        </div>
        {body}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4">
        {followedFaculty.length > 0 && (
          <section className={`${CARD} p-4`} aria-labelledby="following-faculty">
            <h2 id="following-faculty" className="text-[13px] font-semibold text-slate-900">Faculty <span className="font-normal text-slate-500">{followedFaculty.length}</span></h2>
            <p className="mt-0.5 text-xs text-slate-500">Tick to show only their updates.</p>
            <ul className="mt-2 space-y-0.5">
              {followedFaculty.map((id) => {
                const f = facultyOptions.find((x) => String(x.id) === String(id));
                const on = facultyFilter.some((x) => String(x) === String(id));
                return (
                  <li key={id} className="flex items-center gap-1">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 hover:bg-slate-50">
                      <input type="checkbox" checked={on} onChange={() => setFacultyFilter((l) => toggle(l, id))} className="accent-[var(--color-secondary)]" />
                      <FacultyAvatar name={f?.name} photoUrl={f?.photoUrl} className="h-7 w-7 text-[10px]" />
                      <span className="min-w-0 truncate text-[13px] text-slate-700">{f?.name ?? "Faculty member"}</span>
                    </label>
                    <button type="button" onClick={() => follows.follow("faculty", id, f?.name)} title="Unfollow" aria-label={`Unfollow ${f?.name ?? "faculty member"}`} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {followedAreas.length > 0 && (
          <section className={`${CARD} p-4`} aria-labelledby="following-areas">
            <h2 id="following-areas" className="text-[13px] font-semibold text-slate-900">Research areas <span className="font-normal text-slate-500">{followedAreas.length}</span></h2>
            <p className="mt-0.5 text-xs text-slate-500">Click to filter the feed.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {followedAreas.map((id) => {
                const on = areaFilter.some((x) => String(x) === String(id));
                return (
                  <span key={id} className={`${TAG} gap-0 p-0 ${on ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>
                    <button type="button" aria-pressed={on} onClick={() => setAreaFilter((l) => toggle(l, id))} className="py-1 pl-2.5 pr-1 cursor-pointer">{areaName(id)}</button>
                    <button type="button" onClick={() => follows.follow("area", id, areaName(id))} aria-label={`Unfollow ${areaName(id)}`} title="Unfollow" className="rounded-full py-1 pl-0.5 pr-2 opacity-60 hover:opacity-100 cursor-pointer">
                      <X size={11} aria-hidden="true" />
                    </button>
                  </span>
                );
              })}
            </div>
          </section>
        )}

        {follows.savedIds.size > 0 && (
          <section className={`${CARD} p-4`} aria-labelledby="following-saved">
            <h2 id="following-saved" className="text-[13px] font-semibold text-slate-900">Saved positions <span className="font-normal text-slate-500">{follows.savedIds.size}</span></h2>
            <ul className="mt-2 divide-y divide-slate-100">
              {[...follows.savedIds].map((id) => {
                const p = saved.get(id);
                if (!p) return null;
                const closed = p.deadline && new Date(p.deadline).getTime() < Date.now();
                return (
                  <li key={id} className="flex items-start gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <Link to={positionPath(id)} className="block text-[13px] font-medium leading-snug text-slate-900 hover:text-[var(--color-secondary)]">{p.title}</Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {[positionTypeLabel(p.positionType), p.faculty?.name].filter(Boolean).join(" · ")}
                        {p.deadline && <> · {closed ? "Closed" : `by ${shortDate(p.deadline)}`}</>}
                      </p>
                    </div>
                    <button type="button" onClick={() => follows.toggleSaved(id)} title="Remove from saved" aria-label={`Remove ${p.title} from saved`} className="rounded p-1 text-[var(--color-secondary)] hover:bg-slate-100 cursor-pointer">
                      <Bookmark size={14} fill="currentColor" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}

function FilterPill({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 py-0.5 pl-2.5 pr-1 text-xs font-medium text-white">
      {label}
      <button type="button" onClick={onRemove} aria-label={`Remove filter ${label}`} className="rounded-full p-0.5 hover:bg-white/20 cursor-pointer">
        <X size={11} aria-hidden="true" />
      </button>
    </span>
  );
}
