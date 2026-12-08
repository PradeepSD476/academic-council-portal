import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";
import { Check, Loader2, Search, Shield, Users } from "lucide-react";
import toast from "react-hot-toast";
import UserAvatar from "../../components/profile/UserAvatar";
import PhotoViewer from "../../components/profile/PhotoViewer";
import AuthContext from "../../context/auth/authContext";
import { ALL_ROLES, PENDING_FACULTY, ROLE_MANAGEMENT_ROLES } from "../../config/roles";
import { PageHeader, Pager, Skeleton, cardClass, headClass, inputClass, primaryButton } from "./careers/components/ui";

const API = `${import.meta.env.VITE_API_URL}/v1/users`;
const LIMIT = 10;

const ACTIVITY = [
  { value: "all", label: "Any activity" },
  { value: "online", label: "Online now" },
  { value: "1h", label: "Active in the last hour" },
  { value: "24h", label: "Active in the last 24 hours" },
  { value: "7d", label: "Active in the last 7 days" },
  { value: "30d", label: "Active in the last 30 days" },
];

const ROLE_TONES = {
  SUPER_ADMIN: "bg-violet-50 text-violet-700",
  ANNOUNCEMENT_ADMIN: "bg-rose-50 text-rose-700",
  RESOURCE_ADMIN: "bg-amber-50 text-amber-700",
  CAREER_ADMIN: "bg-sky-50 text-sky-700",
  FINANCE_ADMIN: "bg-teal-50 text-teal-700",
  RESEARCH_ADMIN: "bg-indigo-50 text-indigo-700",
  DOCUMENTS_ADMIN: "bg-emerald-50 text-emerald-700",
  FACULTY: "bg-blue-50 text-blue-700",
  PENDING_FACULTY: "bg-amber-50 text-amber-800",
  STUDENT: "bg-slate-100 text-slate-600",
};

const roleLabel = (role) =>
  role === PENDING_FACULTY ? "Faculty (pending)" : (role || "").toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

// Users: search, filter by last activity, and change roles (for roles allowed to).
export default function ManageUsers() {
  const { user: me } = useContext(AuthContext);
  const canEditRoles = ROLE_MANAGEMENT_ROLES.includes(me?.role);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [photoUser, setPhotoUser] = useState(null);
  const closePhoto = useCallback(() => setPhotoUser(null), []);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState("");
  const [activity, setActivity] = useState("all");
  // ?role=PENDING_FACULTY (linked from the overview) opens the list on faculty waiting for approval.
  const [searchParams, setSearchParams] = useSearchParams();
  const role = searchParams.get("role") || "";
  const setRole = (value) => {
    setPage(1);
    setSearchParams(value ? { role: value } : {}, { replace: true });
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = setTimeout(() => {
      axios.get(API, { params: { page, limit: LIMIT, search, activity, role: role || undefined }, withCredentials: true })
        .then(({ data }) => {
          if (!alive || !data?.data) return;
          setUsers(data.data);
          setHasMore(data.data.length >= LIMIT);
        })
        .catch(() => { if (alive) toast.error("Couldn't load users."); })
        .finally(() => { if (alive) setLoading(false); });
    }, search ? 300 : 0);
    return () => { alive = false; clearTimeout(timer); };
  }, [page, search, activity, role]);

  const changeRole = async (userId, newRole, approving = false) => {
    setUpdatingId(userId);
    try {
      await axios.patch(`${API}/${userId}?newRole=${newRole}`, {}, { withCredentials: true });
      setUsers((list) => list.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      toast.success(approving ? "Faculty account approved." : "Role updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't update the role.");
    } finally {
      setUpdatingId(null);
    }
  };

  const roleControl = (u) => {
    if (updatingId === u.id) return <Loader2 size={16} className="animate-spin text-[var(--color-secondary)]" aria-label="Saving" />;
    if (u.id === me?.id) return <span className="text-xs text-slate-400">You</span>;
    if (!canEditRoles) return <span className="text-xs text-slate-400">View only</span>;
    if (u.role === PENDING_FACULTY) {
      return (
        <button type="button" onClick={() => changeRole(u.id, "FACULTY", true)} className={`${primaryButton} px-3 py-1.5 text-xs`}>
          <Check size={13} aria-hidden="true" /> Approve faculty
        </button>
      );
    }
    return (
      <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)} aria-label={`Role for ${u.displayName || u.email}`} className={`${inputClass} w-auto cursor-pointer py-1.5 text-xs`}>
        {ALL_ROLES.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
      </select>
    );
  };

  return (
    <div className="space-y-6">
      {photoUser && <PhotoViewer key={photoUser.id} user={photoUser} onClose={closePhoto} />}
      <PageHeader title="Users" subtitle="Look up accounts and manage who has admin access." />

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1 sm:max-w-md">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search name, email, branch or roll number"
            aria-label="Search users"
            className={`${inputClass} pl-9`}
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role" className={`${inputClass} cursor-pointer sm:w-52`}>
          <option value="">All roles</option>
          <option value={PENDING_FACULTY}>Faculty waiting for approval</option>
          {ALL_ROLES.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
        </select>
        <select value={activity} onChange={(e) => { setActivity(e.target.value); setPage(1); }} aria-label="Last activity" className={`${inputClass} cursor-pointer sm:w-60`}>
          {ACTIVITY.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </select>
      </div>

      {loading && users.length === 0 ? (
        <Skeleton rows={8} />
      ) : users.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <Users size={28} className="mx-auto text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">{role === PENDING_FACULTY && !search ? "No faculty accounts are waiting for approval." : "No users match this search."}</p>
          {!(role === PENDING_FACULTY && !search) && <p className="mt-1 text-xs text-slate-500">Try a different name, role or activity filter.</p>}
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className={`hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_11rem] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 md:grid ${headClass}`}>
            <span>User</span><span>Branch</span><span>Role</span><span className="text-right">Change role</span>
          </div>
          <ul className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {users.map((u) => (
              <li key={u.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_11rem]">
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar user={u} className="h-9 w-9 shrink-0 rounded-full text-xs" onClick={() => setPhotoUser(u)} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{u.displayName || "No name"}</p>
                    <p className="truncate text-xs text-slate-500">{u.email}</p>
                  </div>
                </div>
                <p className="hidden truncate text-[13px] text-slate-600 md:block">{u.branchName || "—"}</p>
                <div className="order-last col-span-2 flex items-center gap-2 md:order-none md:col-span-1">
                  <RoleBadge role={u.role} />
                  {u.branchName && <span className="text-xs text-slate-500 md:hidden">{u.branchName}</span>}
                </div>
                <div className="flex justify-end">{roleControl(u)}</div>
              </li>
            ))}
          </ul>
          <Pager page={page} setPage={setPage} hasMore={hasMore} loading={loading} />
        </div>
      )}
    </div>
  );
}

function RoleBadge({ role }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${ROLE_TONES[role] || ROLE_TONES.STUDENT}`}>
      {role === "SUPER_ADMIN" && <Shield size={11} aria-hidden="true" />}
      {roleLabel(role)}
    </span>
  );
}
