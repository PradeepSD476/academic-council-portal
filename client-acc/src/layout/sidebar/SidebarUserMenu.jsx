import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { ChevronDown, LogOut, Repeat, Settings, UserRound } from "lucide-react";
import UserAvatar from "../../components/profile/UserAvatar";

// The account button at the top of the sidebar and its menu: View my profile, Settings, Switch view (admins) and
// Log out. Keyboard: Enter/Space/ArrowDown opens, arrows move, Escape closes and returns focus.
export default function SidebarUserMenu({ user, isAdmin, view, settingsPath, onSwitchView, onLogout, onNavigate }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const navigate = useNavigate();

  const name = user?.displayName || user?.email || "Student";
  const viewLabel = !isAdmin ? "Student" : view === "admin" ? "Admin view" : "Student view";

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    menuRef.current?.querySelector('[role="menuitem"]')?.focus();
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const close = ({ refocus = false } = {}) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const onMenuKeyDown = (event) => {
    const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]') ?? [])];
    const index = items.indexOf(document.activeElement);
    const focusAt = (i) => items[(i + items.length) % items.length]?.focus();
    if (event.key === "Escape") { event.preventDefault(); close({ refocus: true }); }
    else if (event.key === "ArrowDown") { event.preventDefault(); focusAt(index + 1); }
    else if (event.key === "ArrowUp") { event.preventDefault(); focusAt(index - 1); }
    else if (event.key === "Home") { event.preventDefault(); focusAt(0); }
    else if (event.key === "End") { event.preventDefault(); focusAt(items.length - 1); }
    else if (event.key === "Tab") close();
  };

  const run = (action) => () => {
    close();
    action();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); } }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className="flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-slate-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <UserAvatar user={user} className="h-6 w-6 rounded-full text-[10px]" />
        <span className="min-w-0 truncate text-sm font-semibold text-slate-900">{name}</span>
        <ChevronDown size={14} className={`shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <Motion.div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label="Account"
            onKeyDown={onMenuKeyDown}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
          >
            <div className="px-2.5 py-2">
              <p className="truncate text-xs font-semibold text-slate-900">{name}</p>
              {user?.email && <p className="truncate text-[11px] text-slate-500">{user.email}</p>}
              <span className="mt-1.5 inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" aria-hidden="true" />
                {viewLabel}
              </span>
            </div>
            <div className="my-1 h-px bg-slate-100" role="separator" />
            {user?.id && (
              <MenuItem
                icon={UserRound}
                label="View my profile"
                onSelect={run(() => { navigate(`${settingsPath.startsWith("/admin") ? "/admin" : "/dashboard"}/users/${user.id}`); onNavigate?.(); })}
              />
            )}
            <MenuItem icon={Settings} label="Settings" onSelect={run(() => { navigate(settingsPath); onNavigate?.(); })} />
            {isAdmin && (
              <MenuItem
                icon={Repeat}
                label={view === "admin" ? "Switch to student view" : "Switch to admin view"}
                onSelect={run(onSwitchView)}
              />
            )}
            <div className="my-1 h-px bg-slate-100" role="separator" />
            <MenuItem icon={LogOut} label="Log out" onSelect={run(onLogout)} danger />
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuItem({ icon, label, onSelect, danger = false }) {
  const Icon = icon;
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      onClick={onSelect}
      className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium cursor-pointer outline-none ${
        danger
          ? "text-rose-600 hover:bg-rose-50 focus:bg-rose-50"
          : "text-slate-700 hover:bg-slate-100 focus:bg-slate-100 hover:text-slate-950"
      }`}
    >
      <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </button>
  );
}
