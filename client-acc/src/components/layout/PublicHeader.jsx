import { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiChevronDown, FiMenu, FiX, FiExternalLink } from "react-icons/fi";
import AuthContext from "../../context/auth/authContext";
import UserAvatar from "../profile/UserAvatar";
import { getRoleDefaultPath } from "../../config/roles";

// Public-site header in the institute-website style: a utility strip, the council's
// bilingual name block, and a menu row (which stays pinned while scrolling) with dropdowns.

const WINGS = [
  { name: "Academic Mentorship Wing", path: "/wing/academic-mentorship" },
  { name: "Career Development Wing", path: "/wing/career-development" },
  { name: "Research & Innovation Wing", path: "/wing/research" },
  { name: "Finance & Sponsorship Wing", path: "/wing/finance" },
  { name: "Web, Media & Public Relations", path: "/wing/pr" },
  { name: "All Wings", path: "/wings" },
];

// Signed-out visitors land on login first, then come back to the page they picked.
const PORTAL = [
  { name: "My Courses & Resources", path: "/dashboard/courses" },
  { name: "Career Vault", path: "/dashboard/career-vault" },
  { name: "Research Vault", path: "/dashboard/research-vault" },
  { name: "Doubt Forum", path: "/dashboard/doubts" },
  { name: "Level Up Roadmaps", path: "/dashboard/level-up" },
  { name: "Announcements", path: "/dashboard/announcements" },
  { name: "Important Documents", path: "/dashboard/documents" },
];

const PEOPLE = [
  { name: "ACC Team", path: "/team" },
  { name: "Academic Administrators", path: "/administrators" },
  { name: "Developers", path: "/devs" },
];

const MENU = [
  { name: "Home", path: "/" },
  { name: "Wings", items: WINGS },
  { name: "Portal", items: PORTAL },
  { name: "People", items: PEOPLE },
  { name: "Student Mentorship", href: "/smp/" },
  { name: "FAQs", path: "/faq" },
];

const UTILITY = [
  { name: "ACC Team", path: "/team" },
  // Also under People in the menu row, so it drops out where the strip runs short of room.
  { name: "Academic Administrators", path: "/administrators", wideOnly: true },
  { name: "FAQs", path: "/faq" },
  { name: "InvisionX", href: "https://invisionx.iitp.ac.in", external: true },
  { name: "IIT Patna", href: "https://www.iitp.ac.in", external: true },
  { name: "Academic Section", href: "https://academics.iitp.ac.in", external: true },
  { name: "IITP Moodle", href: "https://ais.iitp.ac.in/moodle/", external: true },
  { name: "AIS Portal", href: "https://ais.iitp.ac.in/", external: true },
];

const isActive = (pathname, entry) =>
  entry.items ? entry.items.some((i) => pathname === i.path || pathname.startsWith(`${i.path}/`)) : pathname === entry.path;

function UtilityLink({ item }) {
  const className = "inline-flex items-center gap-1 text-[15px] text-slate-700 transition-colors hover:text-slate-950";
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
        {item.name}
        <FiExternalLink className="text-[11px] text-slate-400" aria-hidden="true" />
      </a>
    );
  }
  return <Link to={item.path} className={className}>{item.name}</Link>;
}

function MenuItem({ entry, pathname }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const active = isActive(pathname, entry);
  const base = "flex h-12 items-center gap-1.5 px-1.5 text-[15px] uppercase text-slate-800 transition-colors";
  const on = "bg-[#eef0f4] font-semibold text-slate-950";

  useEffect(() => setOpen(false), [pathname]);

  if (!entry.items) {
    const cls = `${base} ${active ? on : "hover:bg-[#eef0f4] hover:font-semibold hover:text-slate-950"}`;
    return entry.href
      ? <a href={entry.href} className={cls}>{entry.name}</a>
      : <Link to={entry.path} className={cls} aria-current={active ? "page" : undefined}>{entry.name}</Link>;
  }

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className={`${base} ${open || active ? on : ""}`}
      >
        {entry.name}
        <FiChevronDown className={`text-[15px] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <ul className="absolute left-0 top-full z-50 min-w-full bg-[#eef0f4] py-1 shadow-[0_6px_14px_-6px_rgba(15,23,42,0.25)]">
          {entry.items.map((item) => {
            const current = pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  aria-current={current ? "page" : undefined}
                  className={`block whitespace-nowrap px-1.5 py-[5px] text-[15px] text-slate-800 transition-colors hover:bg-[#e2e6ec] hover:text-slate-950 ${current ? "font-semibold text-slate-950" : ""}`}
                >
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function AccountLink({ className = "" }) {
  const { user, isAuthenticated } = useContext(AuthContext);
  if (!isAuthenticated) {
    return (
      <span className={`flex items-center gap-2 text-[15px] ${className}`}>
        <Link to="/login" className="font-semibold text-[#0b5394] hover:underline">Login</Link>
        <span className="text-slate-400" aria-hidden="true">|</span>
        <Link to="/register" className="text-slate-700 hover:text-slate-950 hover:underline">Register</Link>
      </span>
    );
  }
  return (
    <Link to={getRoleDefaultPath(user?.role)} className={`flex items-center gap-2 text-[15px] font-semibold text-[#0b5394] hover:underline ${className}`}>
      <UserAvatar user={user} className="h-6 w-6 rounded-md text-[11px]" />
      Open dashboard
    </Link>
  );
}

function Brand({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="Academic & Career Council, IIT Patna: home">
      <img src="/logo.png" alt="" className={`${compact ? "h-11" : "h-[58px]"} w-auto shrink-0 object-contain`} />
      <span className="flex flex-col leading-tight text-slate-900">
        <span lang="hi" className={`font-hindi ${compact ? "text-[17px]" : "text-[26px]"} leading-[1.15]`}>
          शैक्षणिक एवं कैरियर परिषद्
        </span>
        <span className={`font-serif ${compact ? "text-[14px]" : "text-[21px]"} leading-[1.2]`}>
          Academic &amp; Career Council
        </span>
      </span>
    </Link>
  );
}

function MobileMenu({ pathname, onClose }) {
  const [expanded, setExpanded] = useState(null);
  return (
    <nav aria-label="Main" className="border-t border-slate-200 bg-white lg:hidden">
      <ul className="mx-auto max-w-[1280px] px-4 py-2">
        {MENU.map((entry) => (
          <li key={entry.name} className="border-b border-slate-100 last:border-0">
            {entry.items ? (
              <>
                <button
                  type="button"
                  aria-expanded={expanded === entry.name}
                  onClick={() => setExpanded((v) => (v === entry.name ? null : entry.name))}
                  className="flex w-full items-center justify-between py-3 text-[15px] uppercase text-slate-800"
                >
                  {entry.name}
                  <FiChevronDown className={`transition-transform ${expanded === entry.name ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {expanded === entry.name && (
                  <ul className="mb-2 bg-[#eef0f4] py-1">
                    {entry.items.map((item) => (
                      <li key={item.path}>
                        <Link to={item.path} onClick={onClose} className={`block px-3 py-2 text-[15px] text-slate-800 ${pathname === item.path ? "font-semibold" : ""}`}>
                          {item.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : entry.href ? (
              <a href={entry.href} onClick={onClose} className="block py-3 text-[15px] uppercase text-slate-800">{entry.name}</a>
            ) : (
              <Link to={entry.path} onClick={onClose} className={`block py-3 text-[15px] uppercase text-slate-800 ${pathname === entry.path ? "font-semibold" : ""}`}>
                {entry.name}
              </Link>
            )}
          </li>
        ))}
        <li className="flex flex-wrap gap-x-6 gap-y-2 pt-3">
          {UTILITY.filter((item) => item.external).map((item) => <UtilityLink key={item.name} item={item} />)}
        </li>
        <li className="pt-3 pb-2"><AccountLink /></li>
      </ul>
    </nav>
  );
}

export default function PublicHeader() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [pathname]);

  return (
    <>
      {/* Utility strip */}
      <div className="relative z-40 hidden border-t-[3px] border-[#2b2b38] bg-[#f1f4f8] lg:block">
        <div className="mx-auto flex h-12 max-w-[1280px] items-center justify-between px-6 lg:px-12">
          <ul className="flex items-center gap-5 whitespace-nowrap xl:gap-8">
            {UTILITY.map((item) => <li key={item.name} className={item.wideOnly ? "hidden xl:block" : undefined}><UtilityLink item={item} /></li>)}
          </ul>
          <AccountLink />
        </div>
      </div>

      {/* Name block: pinned on small screens, where it carries the menu button */}
      <div className="sticky top-0 z-40 border-b border-slate-300 bg-white lg:static">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-2.5 sm:px-6 lg:px-12 lg:py-4">
          <div className="lg:hidden"><Brand compact /></div>
          <div className="hidden lg:block"><Brand /></div>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle menu"
            className="rounded-md p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <FiX className="text-xl" /> : <FiMenu className="text-xl" />}
          </button>
        </div>
        {mobileOpen && <MobileMenu pathname={pathname} onClose={() => setMobileOpen(false)} />}
      </div>

      {/* Menu row: stays pinned while scrolling on large screens */}
      <nav aria-label="Main" className="sticky top-0 z-40 hidden bg-white shadow-[0_3px_8px_-4px_rgba(99,102,241,0.25)] lg:block">
        <div className="mx-auto flex max-w-[1280px] items-center gap-12 px-6 lg:px-12">
          {MENU.map((entry) => <MenuItem key={entry.name} entry={entry} pathname={pathname} />)}
        </div>
      </nav>
    </>
  );
}
