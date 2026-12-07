import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import AuthContext from "../../context/auth/authContext";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import { getRoleDefaultPath, isAdminRole } from "../../config/roles";
import { ADMIN_NAV, STUDENT_NAV, adminSectionTitle, visibleItems } from "./navItems";
import SidebarItem from "./SidebarItem";
import SidebarSection from "./SidebarSection";
import SidebarUserMenu from "./SidebarUserMenu";

// Dashboard sidebar. `view` is "admin" on /admin routes and "student" elsewhere; admins switch
// between the two from the account menu. On small screens it slides in over the page.
export default function Sidebar({ view, open, onClose }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const careers = useCareersStatus(user?.id);

  const role = user?.role;
  const isAdmin = isAdminRole(role);
  const features = { careers: careers.enabled };

  const switchView = () => {
    navigate(view === "admin" ? "/dashboard/courses" : getRoleDefaultPath(role));
    onClose();
  };

  return (
    <aside
      aria-label="Dashboard navigation"
      className={`fixed left-0 top-16 z-50 flex h-[calc(100vh-64px)] w-60 shrink-0 flex-col border-r border-slate-200 bg-slate-50
        transition-transform duration-200 ease-in-out md:static md:z-auto md:h-full md:translate-x-0
        ${open ? "translate-x-0" : "-translate-x-full"}`}
    >
      <div className="px-2.5 pt-3 pb-1">
        <SidebarUserMenu
          user={user}
          isAdmin={isAdmin}
          view={view}
          onSwitchView={switchView}
          onLogout={logout}
          onNavigate={onClose}
        />
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 scrollbar-thin" data-lenis-prevent>
        {view === "admin" && isAdmin ? (
          <SidebarSection id="admin" title={adminSectionTitle(role)}>
            {visibleItems(ADMIN_NAV, role, features).map((item) => (
              <SidebarItem key={item.to} {...item} onNavigate={onClose} />
            ))}
          </SidebarSection>
        ) : (
          <SidebarSection id="student" title="Student">
            {visibleItems(STUDENT_NAV, role, features).map((item) => (
              <SidebarItem key={item.to} {...item} onNavigate={onClose} />
            ))}
          </SidebarSection>
        )}
      </nav>
    </aside>
  );
}
