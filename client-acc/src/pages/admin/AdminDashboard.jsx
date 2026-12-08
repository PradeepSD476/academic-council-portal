import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, BookOpen, FileText, LayoutDashboard, Megaphone, RefreshCw, UserCheck, Users } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import { ADMIN_NAV, visibleItems } from "../../layout/sidebar/navItems";
import { PENDING_FACULTY, ROLE_MANAGEMENT_ROLES } from "../../config/roles";
import { PageHeader, cardClass, outlineButton } from "./careers/components/ui";

// What each admin area is for, shown under its name in "Manage".
const DESCRIPTIONS = {
  "/admin/manage-courses": "Add courses, instructors and cover images",
  "/admin/manage-users": "Look up accounts and change roles",
  "/admin/manage-resources": "Review and organise course files",
  "/admin/manage-announcements": "Post notices to students",
  "/admin/documents": "Curricula, calendars, timetables and formats",
  "/admin/manage-posts": "Moderate shared interview experiences",
  "/admin/finance-vault": "Scholarships, waivers and loans",
  "/admin/research-vault": "Faculty, positions and submissions",
  "/admin/level-up": "Learning roadmaps and chapters",
  "/admin/careers/review": "Approve scraped job postings",
  "/admin/careers/companies": "Company names, aliases and merges",
  "/admin/careers/ops": "Job sources and pipeline health",
  "/admin/manage-doubts": "Reports, pinned and hidden doubts",
};

const STATS = [
  { key: "userCount", label: "Users", icon: Users, tone: "bg-indigo-50 text-indigo-600" },
  { key: "courseCount", label: "Courses", icon: BookOpen, tone: "bg-blue-50 text-blue-600" },
  { key: "resourceCount", label: "Course files", icon: FileText, tone: "bg-amber-50 text-amber-600" },
  { key: "announcementCount", label: "Announcements", icon: Megaphone, tone: "bg-rose-50 text-rose-600" },
];

const number = (n) => (typeof n === "number" ? n.toLocaleString("en-IN") : "—");

// Admin overview: portal-wide counts, who is online right now, and shortcuts to every admin
// area this role can open.
export default function AdminDashboard() {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState("loading");
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/v1/dashboard/admin`, { withCredentials: true });
      setStats(data?.data ?? {});
      setUpdatedAt(new Date());
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Super admins approve faculty sign-ups, so they see how many are waiting.
  const canApprove = ROLE_MANAGEMENT_ROLES.includes(user?.role);
  const [pendingFaculty, setPendingFaculty] = useState(0);
  useEffect(() => {
    if (!canApprove) return undefined;
    let alive = true;
    axios.get(`${import.meta.env.VITE_API_URL}/v1/users`, { params: { page: 1, limit: 1, role: PENDING_FACULTY }, withCredentials: true })
      .then(({ data }) => { if (alive) setPendingFaculty(data?.pagination?.total ?? data?.data?.length ?? 0); })
      .catch(() => {});
    return () => { alive = false; };
  }, [canApprove, updatedAt]);

  const links = visibleItems(ADMIN_NAV, user?.role, {}).filter((item) => item.to !== "/admin/dashboard");
  const firstName = user?.displayName?.split(" ")[0];
  const loading = status === "loading" && !stats;
  const online = stats?.liveUserCount ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Overview"
        subtitle={`${firstName ? `Welcome back, ${firstName}. ` : ""}Portal-wide numbers and shortcuts to your admin tools.`}
      >
        <span className="text-xs text-slate-500">
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : ""}
        </span>
        <button type="button" onClick={load} disabled={status === "loading"} className={outlineButton}>
          <RefreshCw size={14} className={status === "loading" ? "animate-spin" : ""} aria-hidden="true" /> Refresh
        </button>
      </PageHeader>

      {status === "error" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>The numbers couldn't be loaded. Check your connection and try again.</span>
          <button type="button" onClick={load} className="text-xs font-bold underline cursor-pointer">Retry</button>
        </div>
      )}

      {pendingFaculty > 0 && (
        <Link
          to={`/admin/manage-users?role=${PENDING_FACULTY}`}
          className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition-colors hover:bg-amber-100"
        >
          <UserCheck size={18} className="shrink-0" aria-hidden="true" />
          <span className="flex-1">
            <span className="font-semibold">{pendingFaculty} faculty {pendingFaculty === 1 ? "account is" : "accounts are"} waiting for approval.</span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold">Review <ArrowRight size={14} aria-hidden="true" /></span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {STATS.map(({ key, label, icon, tone }) => {
          const Icon = icon;
          return (
          <div key={key} className={`${cardClass} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`} aria-hidden="true"><Icon size={18} /></span>
            </div>
            {loading ? (
              <div className="mt-1 h-8 w-20 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-primary)]">{number(stats?.[key])}</p>
            )}
          </div>
          );
        })}

        <div className={`${cardClass} p-5 sm:col-span-2 xl:col-span-1`}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Online now</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600" aria-hidden="true"><Activity size={18} /></span>
          </div>
          {loading ? (
            <div className="mt-1 h-8 w-20 animate-pulse rounded bg-slate-100" />
          ) : (
            <p className="mt-1 flex items-center gap-2 text-3xl font-semibold tracking-tight text-[var(--color-primary)]">
              {number(online)}
              {online > 0 && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />}
            </p>
          )}
        </div>
      </div>

      <section aria-labelledby="manage-title" className="space-y-3">
        <h2 id="manage-title" className="text-xs font-bold uppercase tracking-wider text-slate-500">Manage</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {links.map(({ to, label, icon }) => {
            const Icon = icon;
            return (
            <li key={to}>
              <Link to={to} className={`${cardClass} group flex items-center gap-3 p-4 transition hover:border-slate-300 hover:shadow-md`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[var(--color-secondary)]" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">{label}</span>
                  {DESCRIPTIONS[to] && <span className="block truncate text-xs text-slate-500">{DESCRIPTIONS[to]}</span>}
                </span>
                <ArrowRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[var(--color-secondary)]" aria-hidden="true" />
              </Link>
            </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
