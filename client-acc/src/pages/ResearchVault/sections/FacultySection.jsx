import { useState } from "react";
import { Link } from "react-router-dom";
import { Globe, Mail, SearchX, UsersRound } from "lucide-react";
import { researchVaultApi } from "../../../api/researchVaultApi";
import EmptyState from "../../Careers/components/EmptyState";
import AreaTags from "../components/AreaTags";
import FacultyAvatar from "../components/FacultyAvatar";
import { FollowButton, ListSkeleton, SearchBox } from "../components/common";
import { ICON_BUTTON, SELECT, chip } from "../components/ui";
import { facultyPath } from "../researchVault";
import { useVaultList } from "../useVaultList";
import MatchPanel from "./MatchPanel";

// Faculty directory: search and filters, faculty cards, and the "find a research match" panel.
export default function FacultySection({ vault }) {
  const { areas, departments, follows } = vault;
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [areaId, setAreaId] = useState("");
  const [openingsOnly, setOpeningsOnly] = useState(false);
  const areaName = areas.find((a) => String(a.id) === areaId)?.name;

  const list = useVaultList(
    () => researchVaultApi.getFaculty({ search, department, area: areaName, openings: openingsOnly ? "true" : undefined }),
    [search, department, areaName, openingsOnly],
  );
  const filtered = search || department || areaId || openingsOnly;
  const clear = () => { setSearch(""); setDepartment(""); setAreaId(""); setOpeningsOnly(false); };

  let body;
  if (list.loading && list.items.length === 0) body = <ListSkeleton />;
  else if (list.error) body = <EmptyState icon={SearchX} title="Faculty could not be loaded." detail={list.error} action="Retry" onAction={list.reload} />;
  else if (list.items.length === 0) {
    body = <EmptyState icon={UsersRound} title="No faculty match these filters." detail="Try another department or research area." action={filtered ? "Clear filters" : undefined} onAction={clear} />;
  } else {
    body = (
      <ul className={`space-y-3 transition-opacity ${list.loading ? "opacity-60" : ""}`}>
        {list.items.map((f) => <li key={f.id}><FacultyCard faculty={f} areas={areas} follows={follows} /></li>)}
      </ul>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={setSearch} placeholder="Search faculty, departments or topics" className="flex-1" />
          <input
            list="vault-departments"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Any department"
            aria-label="Department"
            className={`${SELECT} sm:w-48`}
          />
          <datalist id="vault-departments">{departments.map((d) => <option key={d} value={d} />)}</datalist>
          <select value={areaId} onChange={(e) => setAreaId(e.target.value)} aria-label="Research area" className={`${SELECT} sm:w-48`}>
            <option value="">All research areas</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" aria-pressed={openingsOnly} onClick={() => setOpeningsOnly((v) => !v)} className={chip(openingsOnly)}>
            Has open positions
          </button>
          <p className="text-[13px] text-slate-500" aria-live="polite">
            {!list.loading && !list.error && `${list.items.length} faculty`}
          </p>
        </div>
        {body}
      </div>

      <aside className="lg:sticky lg:top-4">
        <MatchPanel follows={follows} />
      </aside>
    </div>
  );
}

// A faculty card: photo, name and role, a short bio, research areas, open positions and contact
// icons. The whole card opens the profile (the name link is stretched over it).
function FacultyCard({ faculty, areas, follows }) {
  const open = faculty.openOpeningsCount ?? faculty._count?.openings ?? 0;
  const website = faculty.websiteUrl || faculty.website;
  return (
    <article className="relative rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[var(--color-secondary)]">
      <div className="flex items-start gap-3">
        <FacultyAvatar name={faculty.name} photoUrl={faculty.photoUrl} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold leading-snug text-slate-900">
            <Link to={facultyPath(faculty.id)} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">{faculty.name}</Link>
          </h2>
          <p className="mt-0.5 text-[13px] text-slate-500">{[faculty.designation, faculty.department].filter(Boolean).join(" · ")}</p>
        </div>
        <FollowButton following={follows.isFollowingFaculty(faculty.id)} name={faculty.name} onClick={() => follows.follow("faculty", faculty.id, faculty.name)} />
      </div>

      {faculty.biography && <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{faculty.biography}</p>}
      <AreaTags className="mt-3" areas={faculty.researchAreas} allAreas={areas} followedAreaIds={follows.areaIds} onFollow={follows.follow} />

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
        {open > 0 ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" /> {open} open position{open === 1 ? "" : "s"}
          </span>
        ) : (
          <span className="text-slate-500">No open positions</span>
        )}
        <div className="flex items-center gap-0.5">
          {faculty.email && (
            <a href={`mailto:${faculty.email}`} title={faculty.email} aria-label={`Email ${faculty.name}`} className={ICON_BUTTON}>
              <Mail size={15} aria-hidden="true" />
            </a>
          )}
          {website && (
            <a href={website} target="_blank" rel="noopener noreferrer nofollow" title="Website" aria-label={`${faculty.name}'s website`} className={ICON_BUTTON}>
              <Globe size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
