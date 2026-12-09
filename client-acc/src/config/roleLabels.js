// Role names and badge colours shared by the Users admin page and public profiles.
import { PENDING_FACULTY } from "./roles";

export const ROLE_TONES = {
  SUPER_ADMIN: "bg-violet-50 text-violet-700",
  ANNOUNCEMENT_ADMIN: "bg-rose-50 text-rose-700",
  RESOURCE_ADMIN: "bg-amber-50 text-amber-700",
  CAREER_ADMIN: "bg-sky-50 text-sky-700",
  FINANCE_ADMIN: "bg-teal-50 text-teal-700",
  RESEARCH_ADMIN: "bg-indigo-50 text-indigo-700",
  DOCUMENTS_ADMIN: "bg-emerald-50 text-emerald-700",
  FACULTY: "bg-blue-50 text-blue-700",
  PENDING_FACULTY: "bg-amber-50 text-amber-800",
  STUDENT: "bg-slate-100 text-slate-600",
};

export const roleLabel = (role) =>
  role === PENDING_FACULTY ? "Faculty (pending)" : (role || "").toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

