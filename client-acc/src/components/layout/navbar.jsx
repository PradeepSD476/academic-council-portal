import { useState, useContext } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiMenu,
  FiX,
  FiGrid,
  FiArrowRight,
} from "react-icons/fi";
import { motion as Motion, AnimatePresence } from "framer-motion";
import AuthContext from "../../context/auth/authContext";
import UserAvatar from "../profile/UserAvatar";
import { getRoleDefaultPath } from "../../config/roles";

function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, isAuthenticated } = useContext(AuthContext);
  const location = useLocation();
  const inDashboard = location.pathname.startsWith("/dashboard") || location.pathname.startsWith("/admin");
  const dashboardPath = getRoleDefaultPath(user?.role);

  const menuItems = [
    { name: "Home", path: "/" },
    { name: "Wings", path: "/wings" },
    { name: "ACC Team", path: "/team" },
    { name: "Academic Administrators", path: "/administrators" },
    { name: "FAQs", path: "/faq" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/80 transition-all duration-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Institute Identity */}
          <div className="shrink-0">
            <Link to="/" className="flex items-center gap-3 group">
              <img
                src="/logo.png"
                alt="ACC IIT Patna Logo"
                className="h-10 w-auto object-contain shrink-0 group-hover:scale-105 transition-transform"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
              <div className="flex flex-col">
                <span className="font-bold text-slate-950 text-[14.5px] sm:text-[15px] tracking-tight leading-tight group-hover:text-slate-900 transition-colors">
                  Academic &amp; Career Council
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Nav Links */}
          <div className="hidden lg:flex items-center gap-6 xl:gap-8">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`text-[13.5px] py-1 transition-colors duration-150 relative cursor-pointer ${isActive
                      ? "text-slate-950 font-bold"
                      : "text-slate-600 hover:text-slate-950 font-medium"
                    }`}
                >
                  <span>{item.name}</span>
                  {isActive && (
                    <Motion.div
                      layoutId="activeTabIndicator"
                      className="absolute -bottom-1.5 left-0 right-0 h-[2px] bg-blue-600 rounded-full"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}

            {/* SMP Module Link */}
            <a
              href="/smp/"
              className="text-[13.5px] py-1 text-slate-600 hover:text-slate-950 font-medium transition-colors duration-150 cursor-pointer"
            >
              SMP
            </a>
          </div>

          {/* Desktop Auth Section */}
          <div className="flex items-center shrink-0">
            <div className="hidden lg:flex items-center gap-2.5">
              {!isAuthenticated ? (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold shadow-xs hover:shadow transition-all duration-200 cursor-pointer"
                >
                  <span>Portal Login</span>
                  <FiArrowRight className="text-xs" />
                </Link>
              ) : !inDashboard && (
                // Account actions (settings, switch view, log out) live in the dashboard sidebar.
                <Link
                  to={dashboardPath}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 bg-white/90 border border-slate-200 text-slate-900 text-xs rounded-lg hover:border-slate-300 hover:bg-white transition-all cursor-pointer shadow-2xs"
                >
                  <UserAvatar user={user} className="h-6 w-6 rounded-md text-[11px]" />
                  <span className="font-semibold text-slate-800 text-xs">Open dashboard</span>
                  <FiArrowRight className="text-slate-400 text-xs" />
                </Link>
              )}
            </div>

            {/* Mobile Hamburger toggle */}
            <div className="lg:hidden flex items-center ml-2">
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 text-slate-700 hover:text-slate-950 focus:outline-none rounded-md hover:bg-slate-100 transition-colors"
                aria-label="Toggle menu"
              >
                {isOpen ? <FiX className="text-xl" /> : <FiMenu className="text-xl" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <Motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-white/95 backdrop-blur-xl border-b border-slate-200/80 overflow-hidden"
          >
            <ul className="px-5 py-4 space-y-1">
              {menuItems.map((item) => (
                <li key={item.name}>
                  <Link
                    to={item.path}
                    onClick={() => setIsOpen(false)}
                    className={`block py-2 text-sm font-medium transition-colors ${location.pathname === item.path
                        ? "text-slate-950 font-bold border-l-2 border-blue-600 pl-2.5"
                        : "text-slate-600 hover:text-slate-950"
                      }`}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}

              {/* SMP Module Link (mobile) */}
              <li>
                <a
                  href="/smp/"
                  onClick={() => setIsOpen(false)}
                  className="block py-2 text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors"
                >
                  SMP
                </a>
              </li>

              <li className="pt-4 border-t border-slate-100">
                {!isAuthenticated ? (
                  <Link
                    to="/login"
                    onClick={() => setIsOpen(false)}
                    className="w-full text-center block py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold transition-colors"
                  >
                    Login to Portal
                  </Link>
                ) : (
                  !inDashboard && (
                    <Link
                      to={dashboardPath}
                      onClick={() => setIsOpen(false)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FiGrid className="text-sm" />
                      <span>Open dashboard</span>
                    </Link>
                  )
                )}
              </li>
            </ul>
          </Motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

export default Navbar;

