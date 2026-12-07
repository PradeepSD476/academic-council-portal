import { NavLink } from "react-router-dom";

// One navigation row: icon, label and an optional count badge on the right.
export default function SidebarItem({ to, end, icon, label, badge, onNavigate }) {
  const Icon = icon;
  const Badge = badge;
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
          isActive
            ? "bg-slate-200/70 font-semibold text-slate-950"
            : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950"
        }`
      }
    >
      <Icon size={16} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {Badge && <Badge />}
    </NavLink>
  );
}
