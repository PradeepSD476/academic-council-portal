import { useContext } from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import AuthContext from "../../../context/auth/authContext";
import { ADMIN_ROLES, questionsPath, sectionPath } from "../researchVault";

const TABS = [
  { id: "faculty", label: "Faculty", to: sectionPath("faculty") },
  { id: "experiences", label: "Experiences", to: sectionPath("experiences") },
  { id: "discussions", label: "Discussions", to: questionsPath },
  { id: "resources", label: "Resources", to: sectionPath("resources") },
  { id: "positions", label: "Open positions", to: sectionPath("positions") },
  { id: "following", label: "Following", to: sectionPath("following") },
];

// The Research Vault title, its main action and the section tabs (underlined, like Career Vault).
export default function VaultHeader({ active, subtitle, action }) {
  const { user } = useContext(AuthContext);
  const isAdmin = ADMIN_ROLES.includes(user?.role);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Research Vault</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            {subtitle || "Find a research group, learn from students' experiences and get guidance for your next step."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link to="/admin/research-vault" className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
              <Shield size={14} aria-hidden="true" /> Manage
            </Link>
          )}
          {action}
        </div>
      </header>

      <nav aria-label="Research Vault sections" className="flex gap-5 overflow-x-auto border-b border-slate-200">
        {TABS.map((tab) => {
          const current = tab.id === active;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              aria-current={current ? "page" : undefined}
              className={`-mb-px shrink-0 whitespace-nowrap border-b-2 pb-2.5 pt-1 text-[13px] transition-colors focus-visible:outline-none focus-visible:text-slate-900 ${
                current
                  ? "border-slate-900 font-semibold text-slate-900"
                  : "border-transparent font-medium text-slate-500 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
