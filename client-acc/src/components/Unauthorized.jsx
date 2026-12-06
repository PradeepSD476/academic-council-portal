import React, { useContext } from "react";
import { Link } from "react-router-dom";
import AuthContext from "../context/auth/authContext";
import { getRoleDefaultPath } from "../config/roles";

const Unauthorized = () => {
  const { user } = useContext(AuthContext);
  const backPath = user ? getRoleDefaultPath(user.role) : "/";

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center p-10 text-center gap-4">
      <div className="text-red-600 font-bold text-lg">Access Denied.</div>
      <p className="text-slate-500 text-sm">
        You do not have permission to view this page.
      </p>
      <Link
        to={backPath}
        className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
      >
        Return to Dashboard
      </Link>
    </div>
  );
};

export default Unauthorized;
