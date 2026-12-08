import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { Clock, LogOut } from "lucide-react";
import AuthContext from "../../context/auth/authContext";
import Loading from "../../components/Loading";
import { PENDING_FACULTY, getRoleDefaultPath } from "../../config/roles";

// Where faculty land after signing up and logging in, until a super admin approves the account.
export default function PendingApproval() {
  const { user, loading, logout } = useContext(AuthContext);

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== PENDING_FACULTY) return <Navigate to={getRoleDefaultPath(user.role)} replace />;

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600" aria-hidden="true">
          <Clock size={22} />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">Waiting for approval</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
          Thanks, {user.displayName?.split(" ")[0] || "Professor"}. Your faculty account (<span className="font-medium text-slate-900">{user.email}</span>) has been
          created and is waiting for a council admin to approve it. Once it's approved, sign in again to manage courses and upload course files.
        </p>
        <button
          type="button"
          onClick={logout}
          className="mt-6 inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <LogOut size={14} aria-hidden="true" /> Log out
        </button>
      </div>
    </div>
  );
}
