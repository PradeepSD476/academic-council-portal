import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Briefcase, CalendarDays, ChevronRight, FileSearch, GraduationCap, Hash, Mail, MessagesSquare, Pencil, Shield, UserX } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { profileApi } from "../../api/profileApi";
import UserAvatar from "../../components/profile/UserAvatar";
import { programLabel } from "../../config/academics";
import { ROLE_TONES, roleLabel } from "../../config/roleLabels";
import { typeLabel } from "../CareerVault/experiences";
import { Skeleton, cardClass, outlineButton } from "../admin/careers/components/ui";

const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const joined = (d) => new Date(d).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

// Each kind of contribution: where its items open and what small label they carry.
const SECTIONS = [
  {
    key: "experiences",
    title: "Career Vault experiences",
    icon: Briefcase,
    path: (item) => `/dashboard/career-vault/experiences/${item.id}`,
    chip: (item) => [typeLabel(item.experienceType), item.company?.name].filter(Boolean).join(" · "),
  },
  {
    key: "doubts",
    title: "Doubt Forum questions",
    icon: MessagesSquare,
    path: (item) => `/dashboard/doubts/${item.id}`,
    chip: (item) => (item.status === "RESOLVED" ? "Resolved" : "Open"),
  },
  {
    key: "researchQuestions",
    title: "Research Vault questions",
    icon: FileSearch,
    path: (item) => `/dashboard/research-vault/questions/${item.id}`,
  },
  {
    key: "researchExperiences",
    title: "Research Vault experiences",
    icon: GraduationCap,
    path: (item) => `/dashboard/research-vault/experiences/${item.id}`,
  },
];

// Read-only view of someone's profile and what they've shared publicly. Only your own profile
// offers an "Edit profile" link, which goes to the existing settings page.
export default function UserProfile() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const { user: me } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null); // { notFound, message }

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError(null);
    profileApi.publicProfile(id, controller.signal)
      .then(setData)
      .catch((err) => {
        if (controller.signal.aborted) return;
        const status = err.response?.status;
        setError({
          notFound: status === 404 || status === 400,
          message: err.response?.data?.message || "Couldn't load this profile.",
        });
      });
    return () => controller.abort();
  }, [id]);

  if (error) {
    return (
      <div className={`${cardClass} mx-auto max-w-lg p-10 text-center`}>
        <UserX size={28} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-slate-700">{error.notFound ? "Profile not found" : "Couldn't load this profile"}</p>
        <p className="mt-1 text-xs text-slate-500">{error.notFound ? "This account doesn't exist or has been removed." : error.message}</p>
      </div>
    );
  }

  if (!data) return <Skeleton rows={5} />;

  const { user, activity } = data;
  const isMe = me?.id === user.id;
  const settingsPath = `${pathname.startsWith("/admin") ? "/admin" : "/dashboard"}/settings/profile`;
  const academics = [
    user.program && programLabel(user.program),
    user.branchName,
    user.admissionYear && `${user.admissionYear} batch`,
  ].filter(Boolean).join(" · ");
  const sections = SECTIONS.filter((s) => activity?.[s.key]?.total > 0);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className={`${cardClass} p-6`}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {user.photoURL ? (
            <a href={user.photoURL} target="_blank" rel="noopener noreferrer" aria-label={`Open ${user.displayName}'s photo`} className="self-start">
              <UserAvatar user={user} className="h-20 w-20 rounded-full text-2xl" />
            </a>
          ) : (
            <UserAvatar user={user} className="h-20 w-20 self-start rounded-full text-2xl" />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-900">{user.displayName || "Unnamed user"}</h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${ROLE_TONES[user.role] || ROLE_TONES.STUDENT}`}>
                    {user.role !== "STUDENT" && <Shield size={11} aria-hidden="true" />}
                    {roleLabel(user.role)}
                  </span>
                  {academics && <span className="text-[13px] text-slate-600">{academics}</span>}
                </div>
              </div>
              {isMe && (
                <Link to={settingsPath} className={outlineButton}>
                  <Pencil size={14} aria-hidden="true" /> Edit profile
                </Link>
              )}
            </div>

            <dl className="mt-4 grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
              {user.email && (
                <div className="flex min-w-0 items-center gap-2">
                  <dt className="sr-only">Email</dt>
                  <Mail size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                  <dd className="min-w-0 truncate">
                    <a href={`mailto:${user.email}`} className="text-[var(--color-secondary)] hover:underline">{user.email}</a>
                  </dd>
                </div>
              )}
              {user.rollNo && (
                <div className="flex items-center gap-2">
                  <dt className="sr-only">Roll number</dt>
                  <Hash size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                  <dd className="text-slate-700">{user.rollNo}</dd>
                </div>
              )}
              {user.createdAt && (
                <div className="flex items-center gap-2">
                  <dt className="sr-only">Joined</dt>
                  <CalendarDays size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                  <dd className="text-slate-700">Joined {joined(user.createdAt)}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </section>

      {sections.length === 0 ? (
        <div className={`${cardClass} p-8 text-center`}>
          <p className="text-sm font-semibold text-slate-700">No public activity yet.</p>
          <p className="mt-1 text-xs text-slate-500">
            {isMe ? "Experiences, doubts and research posts you share will show up here." : "Experiences, doubts and research posts they share will show up here."}
          </p>
        </div>
      ) : (
        sections.map((section) => {
          const { total, items } = activity[section.key];
          const Icon = section.icon;
          return (
            <section key={section.key}>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Icon size={15} className="text-slate-400" aria-hidden="true" />
                {section.title}
                <span className="font-normal text-slate-400">{total}</span>
              </h2>
              <ul className={`${cardClass} divide-y divide-slate-100 overflow-hidden`}>
                {items.map((item) => {
                  const chip = section.chip?.(item);
                  return (
                    <li key={item.id}>
                      <Link to={section.path(item)} className="group flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            {chip && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">{chip}</span>}
                            {shortDate(item.createdAt)}
                          </p>
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-slate-300 group-hover:text-slate-600" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {total > items.length && (
                <p className="mt-1.5 text-xs text-slate-500">Showing the latest {items.length} of {total}.</p>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
