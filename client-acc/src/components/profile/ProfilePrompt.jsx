import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Bell, UserRound, X } from 'lucide-react';
import AuthContext from '../../context/auth/authContext';

// Shown once per browser session (each time someone opens the portal) to signed-in users, pointing
// them at their profile for notification settings and personal details. sessionStorage may be
// blocked; then the prompt is simply not remembered and can show again.
const KEY = 'profilePrompt.seen';
const HIDDEN_ON = ['/profile', '/login', '/register', '/login-with-roll', '/pending-approval', '/alerts/unsubscribe'];
const isHidden = (pathname) => HIDDEN_ON.includes(pathname) || /^\/(dashboard|admin)\/settings(\/|$)/.test(pathname);

const seen = (userId) => { try { return sessionStorage.getItem(KEY) === String(userId); } catch { return false; } };
const markSeen = (userId) => { try { sessionStorage.setItem(KEY, String(userId)); } catch { /* not remembered; harmless */ } };

export default function ProfilePrompt() {
  const { user, loading } = useContext(AuthContext);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  const primary = useRef(null);

  useEffect(() => {
    // Faculty waiting for approval can't open settings yet, so there is nothing to point them at.
    if (loading || !user?.id || user.role === 'PENDING_FACULTY' || seen(user.id)) return;
    if (isHidden(pathname)) return;
    markSeen(user.id);
    setOpen(true);
  }, [loading, user?.id, user?.role, pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    primary.current?.focus();
    const keydown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
      if (event.key === 'Tab') {
        const items = dialog.current?.querySelectorAll('button, [href]');
        const first = items?.[0]; const last = items?.[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('keydown', keydown); previous?.focus?.(); };
  }, [open]);

  if (!open) return null;
  const close = () => setOpen(false);

  return createPortal(
    <div data-lenis-prevent className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="profile-prompt-title" className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"><X size={18} /></button>
        <h2 id="profile-prompt-title" className="pr-8 text-lg font-bold text-slate-900">Keep your profile up to date</h2>
        <p className="mt-2 text-sm text-slate-600">Email notifications are off by default. Visit your profile to choose which updates you want and to check your personal details.</p>
        <ul className="mt-4 space-y-2 text-sm text-slate-700">
          <li className="flex items-center gap-2"><Bell size={16} className="text-blue-600" />Notification settings: resources, Career Vault, jobs &amp; internships</li>
          <li className="flex items-center gap-2"><UserRound size={16} className="text-blue-600" />Personal info: name and photo</li>
        </ul>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={close} className="academic-btn-outline">Later</button>
          <Link ref={primary} to="/dashboard/settings/profile" onClick={close} className="academic-btn-primary text-center">Go to profile</Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
