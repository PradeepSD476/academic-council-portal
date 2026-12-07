import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BookOpen, ChevronRight, Globe, Linkedin, Mail, MapPin, UserRound } from "lucide-react";
import { researchVaultApi } from "../../api/researchVaultApi";
import JobDescription from "../Careers/components/JobDescription";
import AreaTags from "./components/AreaTags";
import { FollowButton, UnfollowDialog } from "./components/common";
import { Breadcrumb, DetailMissing, DetailSkeleton, Section } from "./components/detail";
import FacultyAvatar from "./components/FacultyAvatar";
import { ICON_BUTTON, TAG } from "./components/ui";
import { deadlineTag, isOpenPosition, positionPath, positionTypeLabel, sectionPath, shortDate } from "./researchVault";
import { useFollows } from "./useFollows";

const LINKS = [
  { key: "email", icon: Mail, label: "Email", href: (v) => `mailto:${v}` },
  { key: "websiteUrl", altKey: "website", icon: Globe, label: "Lab or department website" },
  { key: "personalWebsiteUrl", icon: UserRound, label: "Personal website" },
  { key: "googleScholarUrl", icon: BookOpen, label: "Google Scholar" },
  { key: "linkedinUrl", icon: Linkedin, label: "LinkedIn" },
];

// A faculty member's profile, like a company page: who they are and how to reach them, their
// research, then the positions they have open.
export default function FacultyDetail() {
  const { facultyId } = useParams();
  const follows = useFollows();
  const [faculty, setFaculty] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    researchVaultApi.getFacultyProfileById(facultyId)
      .then((res) => {
        if (!alive) return;
        setFaculty(res.data?.data || null);
        setStatus(res.data?.data ? "ready" : "missing");
        researchVaultApi.recordFacultyView(facultyId).catch(() => {});
      })
      .catch((err) => { if (alive) setStatus(err.response?.status === 404 ? "missing" : "error"); });
    return () => { alive = false; };
  }, [facultyId]);

  // Open positions first, soonest deadline first; closed ones after.
  const [open, closed] = useMemo(() => {
    const list = faculty?.openings || faculty?.positions || [];
    const byDeadline = (a, b) => (a.deadline ? new Date(a.deadline) : Infinity) - (b.deadline ? new Date(b.deadline) : Infinity);
    const isOpen = (o) => o.computedStatus === "OPEN" || (o.status !== "CLOSED" && isOpenPosition(o));
    return [list.filter(isOpen).sort(byDeadline), list.filter((o) => !isOpen(o))];
  }, [faculty]);

  if (status === "loading") return <DetailSkeleton />;
  if (status !== "ready") return <DetailMissing what="faculty profile" missing={status === "missing"} backTo={sectionPath("faculty")} backLabel="Back to faculty" />;

  const links = LINKS
    .map((l) => ({ ...l, value: faculty[l.key] || (l.altKey ? faculty[l.altKey] : null) }))
    .filter((l) => l.value);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Breadcrumb trail={[{ label: "Research Vault", to: sectionPath("faculty") }, { label: "Faculty", to: sectionPath("faculty") }]} current={faculty.name} />

      <header className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <FacultyAvatar name={faculty.name} photoUrl={faculty.photoUrl} className="h-16 w-16 text-lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{faculty.name}</h1>
            <p className="mt-0.5 text-[14px] text-slate-500">{[faculty.designation, faculty.department].filter(Boolean).join(" · ")}</p>
            {faculty.officeLocation && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><MapPin size={13} aria-hidden="true" /> {faculty.officeLocation}</p>
            )}
          </div>
          <FollowButton following={follows.isFollowingFaculty(faculty.id)} name={faculty.name} onClick={() => follows.follow("faculty", faculty.id, faculty.name)} />
        </div>

        <dl className="mt-5 flex gap-8 border-t border-slate-100 pt-4">
          <Stat value={open.length} label={open.length === 1 ? "open position" : "open positions"} />
          {faculty.researchAreas?.length > 0 && <Stat value={faculty.researchAreas.length} label={faculty.researchAreas.length === 1 ? "research area" : "research areas"} />}
        </dl>

        {(links.length > 0 || faculty.researchAreas?.length > 0) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <AreaTags areas={faculty.researchAreas} followedAreaIds={follows.areaIds} onFollow={follows.follow} />
            {links.length > 0 && (
              <div className="flex items-center gap-0.5">
                {links.map(({ key, icon, label, href, value }) => {
                  const Icon = icon;
                  return (
                    <a key={key} href={href ? href(value) : value} target="_blank" rel="noopener noreferrer nofollow" title={label} aria-label={label} className={`${ICON_BUTTON} h-9 w-9`}>
                      <Icon size={17} aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </header>

      <div className="space-y-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <Section id="fac-positions" title={`Open positions (${open.length})`}>
          {open.length === 0 ? (
            <p className="text-[13px] text-slate-500">No open positions right now. Follow {faculty.name} to hear when one is posted.</p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {open.map((o) => <OpeningRow key={o.id} opening={o} />)}
            </ul>
          )}
          {closed.length > 0 && (
            <details className="group pt-1">
              <summary className="cursor-pointer text-[13px] font-medium text-slate-600 hover:text-slate-900">Closed positions ({closed.length})</summary>
              <ul className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 opacity-75">
                {closed.map((o) => <OpeningRow key={o.id} opening={o} closed />)}
              </ul>
            </details>
          )}
        </Section>

        {faculty.biography && (
          <Section id="fac-about" title="About"><JobDescription text={faculty.biography} /></Section>
        )}
        {faculty.publications && (
          <Section id="fac-publications" title="Research and publications"><JobDescription text={faculty.publications} /></Section>
        )}
      </div>

      <UnfollowDialog follows={follows} />
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

// One opening on the profile: title, type, seats and deadline, linking to the position page.
function OpeningRow({ opening: o, closed = false }) {
  const urgency = deadlineTag(o.deadline);
  const seats = o.positionsAvailable ?? 1;
  const filled = o.positionsFilled ?? 0;
  return (
    <li>
      <Link to={positionPath(o.id)} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug text-slate-900">{o.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            {o.positionType && <span className={`${TAG} bg-slate-100 text-slate-700`}>{positionTypeLabel(o.positionType)}</span>}
            {!closed && urgency && <span className={`${TAG} ${urgency.tone}`}>{urgency.label}</span>}
            <span>{filled > 0 ? `${filled} of ${seats} filled` : `${seats} ${seats === 1 ? "seat" : "seats"}`}</span>
            {o.deadline && <span>· {closed ? "Closed" : `Apply by ${shortDate(o.deadline)}`}</span>}
          </div>
        </div>
        <ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
      </Link>
    </li>
  );
}
