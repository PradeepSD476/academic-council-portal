import { useNavigate } from "react-router-dom";
import { Bell, ChevronLeft, UserRound } from "lucide-react";
import SidebarItem from "./SidebarItem";
import SidebarSection from "./SidebarSection";

// Sidebar contents while on a settings page: a way back to the app and the settings pages.
// `base` is "/dashboard" or "/admin", so admins stay in the view they came from.
export default function SettingsNav({ base, returnTo, onNavigate }) {
  const navigate = useNavigate();

  return (
    <>
      <div className="px-2.5 pt-3 pb-1">
        <button
          type="button"
          onClick={() => { navigate(returnTo); onNavigate(); }}
          className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950 cursor-pointer"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Back to app
        </button>
      </div>
      <nav aria-label="Settings" className="flex-1 overflow-y-auto px-2.5 pb-4 scrollbar-thin" data-lenis-prevent>
        <SidebarSection id="settings-personal" title="Personal">
          <SidebarItem to={`${base}/settings/profile`} icon={UserRound} label="Profile" onNavigate={onNavigate} />
          <SidebarItem to={`${base}/settings/notifications`} icon={Bell} label="Notifications" onNavigate={onNavigate} />
        </SidebarSection>
      </nav>
    </>
  );
}
