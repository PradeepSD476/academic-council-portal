import { useContext, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthContext from "../../context/auth/authContext";
import { useCareersStatus } from "../../hooks/useCareersStatus";
import { getRoleDefaultPath, isAdminRole } from "../../config/roles";
import { ADMIN_NAV, STUDENT_NAV, adminSectionTitle, visibleItems } from "./navItems";
import SettingsNav from "./SettingsNav";
import SidebarItem from "./SidebarItem";
import SidebarSection from "./SidebarSection";
import SidebarUserMenu from "./SidebarUserMenu";
import ChristmasOnly from "../../components/seasonal/ChristmasOnly";

// The last non-settings page, so "Back to app" returns there. Lost on reload (then the view's
// default page is used), which is fine for a back link.
let lastAppPath = null;

// Dashboard sidebar. `view` is "admin" on /admin routes and "student" elsewhere; admins switch
// between the two from the account menu. On settings pages it shows the settings menu instead.
// On small screens it slides in over the page.
export default function Sidebar({ view, open, onClose }) {
  const { user, logout } = useContext(AuthContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const careers = useCareersStatus(user?.id);

  const role = user?.role;
  const isAdmin = isAdminRole(role);
  const features = { careers: careers.enabled };
  const base = view === "admin" ? "/admin" : "/dashboard";
  const inSettings = pathname.startsWith(`${base}/settings`);
  const homePath = view === "admin" ? getRoleDefaultPath(role) : "/dashboard/courses";

  useEffect(() => {
    if (!inSettings) lastAppPath = pathname;
  }, [inSettings, pathname]);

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
      {inSettings ? (
        <SettingsNav
          base={base}
          returnTo={lastAppPath?.startsWith(base) ? lastAppPath : homePath}
          onNavigate={onClose}
        />
      ) : (
        <>
          <div className="px-2.5 pt-3 pb-1">
            <SidebarUserMenu
              user={user}
              isAdmin={isAdmin}
              view={view}
              settingsPath={`${base}/settings/profile`}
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
          <ChristmasOnly>
            <div aria-hidden="true" className="pointer-events-none shrink-0 px-4 pt-2 pb-4 text-center select-none">
              <img src="/seasonal/gifts.webp" alt="" className="mx-auto w-[120px]" />
              <p className="mt-1 text-[11px] font-medium text-slate-500">Merry Christmas from ACC</p>
            </div>
          </ChristmasOnly>
        </>
      )}
    </aside>
  );
}
