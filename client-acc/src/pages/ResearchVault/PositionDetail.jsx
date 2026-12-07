import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bookmark, BriefcaseBusiness, Building2, CalendarDays, Clock, ExternalLink, Hourglass, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { researchVaultApi } from "../../api/researchVaultApi";
import JobDescription from "../Careers/components/JobDescription";
import AreaTags from "./components/AreaTags";
import { Breadcrumb, DetailMissing, DetailSkeleton, Fact, Muted, Section } from "./components/detail";
import FacultyAvatar from "./components/FacultyAvatar";
import { ICON_BUTTON, TAG } from "./components/ui";
import { daysLeft, errorMessage, facultyPath, isOpenPosition, positionTypeLabel, sectionPath, shortDate } from "./researchVault";

// One research position, laid out like a job posting: who is offering it, the key facts, save
// and apply, then the full description, eligibility and how to apply.
export default function PositionDetail() {
  const { positionId } = useParams();
  const [position, setPosition] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    researchVaultApi.getPositionById(positionId)
      .then((res) => { if (alive) { setPosition(res.data?.data || null); setStatus(res.data?.data ? "ready" : "missing"); } })
      .catch((err) => { if (alive) setStatus(err.response?.status === 404 ? "missing" : "error"); });
    return () => { alive = false; };
  }, [positionId]);

  if (status === "loading") return <DetailSkeleton />;
  if (status !== "ready") {
    return <DetailMissing what="position" missing={status === "missing"} backTo={sectionPath("positions")} backLabel="Back to open positions" />;
  }

  const saved = Boolean(position.isBookmarked ?? position.bookmarked);
  const toggleSaved = async () => {
    try {
      const res = await researchVaultApi.toggleBookmarkPosition(position.id);
      const now = res.data?.data?.bookmarked ?? !saved;
      setPosition((p) => ({ ...p, isBookmarked: now, bookmarked: now }));
      toast.success(now ? "Position saved. Find it under Following." : "Removed from saved positions.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not update the saved position."));
    }
  };

  const open = isOpenPosition(position);
  const days = daysLeft(position.deadline);
  const faculty = position.faculty;
  const howToApply = position.howToApply || position.applicationInstructions;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Breadcrumb trail={[{ label: "Research Vault", to: sectionPath("positions") }, { label: "Open positions", to: sectionPath("positions") }]} current={position.title} />

      <article className="rounded-xl border border-slate-200 bg-white">
        <header className="space-y-4 p-5 sm:p-6">
          {!open && <span className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">Closed: no longer taking applications</span>}
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-2xl">{position.title}</h1>
              {faculty && (
                <p className="mt-1 text-[14px] font-medium text-slate-500">
                  <Link to={facultyPath(faculty.id)} className="hover:text-[var(--color-secondary)] hover:underline">{faculty.name}</Link>
                  {faculty.designation && <span className="font-normal"> · {faculty.designation}</span>}
                </p>
              )}
            </div>
            {faculty && <FacultyAvatar name={faculty.name} photoUrl={faculty.photoUrl} className="h-14 w-14 text-base" />}
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Fact icon={BriefcaseBusiness} label="Type">{positionTypeLabel(position.positionType) || <Muted>Not stated</Muted>}</Fact>
            <Fact icon={Building2} label="Department">{faculty?.department || <Muted>Not stated</Muted>}</Fact>
            <Fact icon={Hourglass} label="Apply by">{position.deadline ? shortDate(position.deadline) : <Muted>Rolling</Muted>}</Fact>
            <Fact icon={Clock} label="Posted">{position.createdAt ? shortDate(position.createdAt) : <Muted>Unknown</Muted>}</Fact>
          </dl>

          {position.researchAreas?.length > 0 && <AreaTags areas={position.researchAreas} />}

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <p className="flex items-center gap-1.5 text-[13px] text-slate-600">
              <CalendarDays size={16} className="text-slate-400" aria-hidden="true" />
              {days === null ? "No fixed deadline" : days < 0 ? `Deadline passed on ${shortDate(position.deadline)}` : days === 0 ? "Last day to apply" : `${days} ${days === 1 ? "day" : "days"} left to apply`}
            </p>
            <div className="ml-auto flex items-center gap-1">
              <button type="button" onClick={toggleSaved} aria-pressed={saved} title={saved ? "Remove from saved" : "Save"} aria-label={saved ? "Remove from saved" : "Save position"} className={`${ICON_BUTTON} h-9 w-9 ${saved ? "text-[var(--color-secondary)]" : ""}`}>
                <Bookmark size={17} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
              </button>
              {faculty && (
                <Link to={facultyPath(faculty.id)} title="Faculty profile" aria-label="Faculty profile" className={`${ICON_BUTTON} h-9 w-9`}>
                  <UserRound size={17} aria-hidden="true" />
                </Link>
              )}
              {position.applicationUrl && open && (
                <a href={position.applicationUrl} target="_blank" rel="noopener noreferrer nofollow" className="ml-2 inline-flex items-center gap-1.5 rounded-md bg-[var(--color-secondary)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90">
                  Apply now <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </header>

        <div className="space-y-7 border-t border-slate-200 p-5 sm:p-6">
          {position.description && (
            <Section id="pos-about" title="About the position"><JobDescription text={position.description} /></Section>
          )}
          {position.eligibility && (
            <Section id="pos-eligibility" title="Eligibility"><JobDescription text={position.eligibility} /></Section>
          )}
          {position.requirements && (
            <Section id="pos-requirements" title="Requirements"><JobDescription text={position.requirements} /></Section>
          )}
          {(howToApply || position.applicationUrl) && (
            <Section id="pos-apply" title="How to apply">
              {howToApply && <JobDescription text={howToApply} />}
              {position.applicationUrl && (
                <a href={position.applicationUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-secondary)] hover:underline">
                  Application form <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </Section>
          )}
          {faculty && (
            <Section id="pos-faculty" title="Posted by">
              <Link to={facultyPath(faculty.id)} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50">
                <FacultyAvatar name={faculty.name} photoUrl={faculty.photoUrl} />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-slate-900">{faculty.name}</p>
                  <p className="text-xs text-slate-500">{[faculty.designation, faculty.department].filter(Boolean).join(" · ")}</p>
                </div>
                <span className={`${TAG} ml-auto bg-slate-100 text-slate-600`}>View profile</span>
              </Link>
            </Section>
          )}
        </div>
      </article>
    </div>
  );
}
