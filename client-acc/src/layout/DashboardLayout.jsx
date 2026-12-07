import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Sidebar from "./sidebar/Sidebar";

// Shell for /dashboard and /admin pages: sidebar on the left, the routed page on the right.
export default function DashboardLayout() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const view = pathname.startsWith("/admin") ? "admin" : "student";

  return (
    <div className="relative flex h-[calc(100vh-64px)] overflow-hidden bg-[#F8FAFC] text-slate-800">
      {/* Mobile: toggle and backdrop */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close sidebar" : "Open sidebar"}
        aria-expanded={open}
        className={`fixed top-32 z-[60] flex h-9 w-9 items-center justify-center rounded-r-lg border border-slate-200 bg-white text-slate-800 shadow-md transition-all hover:bg-slate-50 cursor-pointer md:hidden
          ${open ? "left-60" : "left-0"}`}
      >
        {open ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
      </button>
      {open && <div className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setOpen(false)} />}

      <Sidebar view={view} open={open} onClose={() => setOpen(false)} />

      <main className="h-full min-w-0 flex-1 overflow-y-auto bg-[#F8FAFC]" data-lenis-prevent>
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
