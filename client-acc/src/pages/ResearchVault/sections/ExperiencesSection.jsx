import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, FileText, FlaskConical, GraduationCap, MessageSquare, NotebookPen, SearchX } from "lucide-react";
import toast from "react-hot-toast";
import AuthContext from "../../../context/auth/authContext";
import { researchVaultApi } from "../../../api/researchVaultApi";
import UserAvatar from "../../../components/profile/UserAvatar";
import UserLink from "../../../components/profile/UserLink";
import EmptyState from "../../Careers/components/EmptyState";
import AreaTags from "../components/AreaTags";
import { ListSkeleton, SearchBox, StatusTag } from "../components/common";
import { SELECT, TAG, chip } from "../components/ui";
import {
  EXPERIENCE_TYPES, authorLabel, authorName, errorMessage, experiencePath, experienceTypeLabel, guideOf, listOf, shortDate,
} from "../researchVault";
import { useVaultList } from "../useVaultList";
import ShareExperienceDialog from "./ShareExperienceDialog";

// Students' research experiences as a discussion-style list, with type chips and a "My
// submissions" view that shows review status.
export default function ExperiencesSection({ vault, formOpen, setFormOpen }) {
  const { user } = useContext(AuthContext);
  const { areas, departments, facultyOptions, follows } = vault;
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [areaId, setAreaId] = useState("");
  const [type, setType] = useState("");
  const [showMine, setShowMine] = useState(false);
  const [mine, setMine] = useState(null);
  const areaName = areas.find((a) => String(a.id) === areaId)?.name;

  const list = useVaultList(
    () => researchVaultApi.getExperiences({ search, area: areaName, department, ...(type ? { experienceType: type } : {}) }),
    [search, areaName, department, type],
  );

  const loadMine = () =>
    researchVaultApi.getMyExperiences()
      .then((res) => setMine(listOf(res)))
      .catch((error) => { setMine([]); toast.error(errorMessage(error)); });

  const toggleMine = () => {
    if (!showMine && mine === null) loadMine();
    setShowMine(!showMine);
  };

  const submitted = () => {
    setFormOpen(false);
    setShowMine(true);
    loadMine();
  };

  let body;
  if (showMine) {
    body = mine === null ? <ListSkeleton rows={2} className="h-20" /> : mine.length === 0 ? (
      <EmptyState icon={NotebookPen} title="You haven't shared an experience yet." detail="Your submissions and their review status will show here." action="Share an experience" onAction={() => setFormOpen(true)} />
    ) : (
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {mine.map((e) => (
          <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusTag status={e.status} />
                {e.experienceType && <span className={`${TAG} bg-slate-100 text-slate-600`}>{experienceTypeLabel(e.experienceType)}</span>}
              </div>
              <Link to={experiencePath(e.id)} className="mt-1 block text-[14px] font-semibold text-slate-900 hover:text-[var(--color-secondary)]">{e.title}</Link>
              {e.status === "REJECTED" && e.reviewNote && <p className="mt-1 text-xs text-rose-700">Reviewer's note: {e.reviewNote}</p>}
            </div>
            <time className="shrink-0 text-xs text-slate-500" dateTime={e.createdAt}>{shortDate(e.createdAt)}</time>
          </li>
        ))}
      </ul>
    );
  } else if (list.loading && list.items.length === 0) {
    body = <ListSkeleton />;
  } else if (list.error) {
    body = <EmptyState icon={SearchX} title="Experiences could not be loaded." detail={list.error} action="Retry" onAction={list.reload} />;
  } else if (list.items.length === 0) {
    body = <EmptyState icon={NotebookPen} title={type ? "No experiences of this type yet." : "No experiences yet."} detail="Be the first to share what your research work was like." action="Share an experience" onAction={() => setFormOpen(true)} />;
  } else {
    body = (
      <div className={`border-t border-slate-200 transition-opacity ${list.loading ? "opacity-60" : ""}`}>
        {list.items.map((e) => <ExperienceRow key={e.id} experience={e} areas={areas} follows={follows} />)}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!showMine && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchBox value={search} onChange={setSearch} placeholder="Search experiences" className="flex-1" />
          <input list="vault-departments-exp" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Any department" aria-label="Department" className={`${SELECT} sm:w-48`} />
          <datalist id="vault-departments-exp">{departments.map((d) => <option key={d} value={d} />)}</datalist>
          <select value={areaId} onChange={(e) => setAreaId(e.target.value)} aria-label="Research area" className={`${SELECT} sm:w-48`}>
            <option value="">All research areas</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 pb-1 scrollbar-none" role="group" aria-label="Experience type">
          {[{ value: "", label: "All" }, ...EXPERIENCE_TYPES].map((t) => (
            <button key={t.value} type="button" aria-pressed={!showMine && type === t.value} onClick={() => { setType(t.value); setShowMine(false); }} className={chip(!showMine && type === t.value)}>
              {t.label}
            </button>
          ))}
        </div>
        {user && (
          <button type="button" aria-pressed={showMine} onClick={toggleMine} className={`${chip(showMine)} mb-1`}>
            <FileText size={13} aria-hidden="true" /> My submissions
          </button>
        )}
      </div>

      {body}

      {formOpen && <ShareExperienceDialog areas={areas} facultyOptions={facultyOptions} onClose={() => setFormOpen(false)} onSubmitted={submitted} />}
    </div>
  );
}

// One experience: author and date, title, the summary, where/with whom/how long, then comments,
// type and research areas.
function ExperienceRow({ experience: e, areas, follows }) {
  const guide = guideOf(e);
  return (
    <article className="flex gap-3 border-b border-slate-200 py-4">
      <UserAvatar user={{ displayName: authorName(e.uploadedBy), photoURL: e.uploadedBy?.photoURL }} profileId={e.uploadedBy?.id} className="mt-0.5 h-8 w-8 rounded-full text-xs" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">
          <UserLink userId={e.uploadedBy?.id} className="font-medium text-slate-700">{authorLabel(e.uploadedBy)}</UserLink>
          <span aria-hidden="true"> · </span>
          <time dateTime={e.createdAt}>{shortDate(e.createdAt)}</time>
        </p>
        <h2 className="mt-0.5 text-[15px] font-semibold leading-snug text-slate-900">
          <Link to={experiencePath(e.id)} className="hover:text-[var(--color-secondary)] focus-visible:underline focus-visible:outline-none">{e.title}</Link>
        </h2>
        {e.summary && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{e.summary}</p>}

        {(e.labName || guide || e.duration) && (
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            {e.labName && <span className="inline-flex items-center gap-1"><FlaskConical size={13} aria-hidden="true" /> {e.labName}</span>}
            {guide && <span className="inline-flex items-center gap-1"><GraduationCap size={13} aria-hidden="true" /> {guide.label}{guide.external ? " (external)" : ""}</span>}
            {e.duration && <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" /> {e.duration}</span>}
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
          <Link to={`${experiencePath(e.id)}#comments`} className="inline-flex items-center gap-1 hover:text-slate-900" aria-label={`${e._count?.comments ?? e.commentCount ?? 0} comments`}>
            <MessageSquare size={14} aria-hidden="true" /> {e._count?.comments ?? e.commentCount ?? 0}
          </Link>
          {e.experienceType && <span className={`${TAG} bg-slate-100 text-slate-600`}>{experienceTypeLabel(e.experienceType)}</span>}
          <AreaTags areas={e.researchAreas} allAreas={areas} followedAreaIds={follows.areaIds} onFollow={follows.follow} />
        </div>
      </div>
    </article>
  );
}
