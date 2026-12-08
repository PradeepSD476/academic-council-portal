// Dashboard sidebar navigation, as data. Sidebar.jsx filters each list by the user's role
// (`roles`, omitted = everyone in that view) and by feature gates (`requires`).
import {
  Activity,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  FileSearch,
  FileText,
  FolderOpen,
  Landmark,
  Layers,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import NewJobsBadge from "../../pages/Careers/components/NewJobsBadge";
import ReviewCountBadge from "../../pages/admin/careers/components/ReviewCountBadge";
import {
  ANNOUNCEMENT_ADMIN_ROLES,
  CAREER_ADMIN_ROLES,
  COURSE_ADMIN_ROLES,
  DOCUMENTS_ADMIN_ROLES,
  DOUBT_ADMIN_ROLES,
  FINANCE_ADMIN_ROLES,
  OVERVIEW_ADMIN_ROLES,
  RESEARCH_ADMIN_ROLES,
  ROADMAP_ADMIN_ROLES,
  USER_VIEW_ROLES,
} from "../../config/roles";

export const STUDENT_NAV = [
  { to: "/dashboard/courses", label: "My Courses", icon: Layers },
  { to: "/dashboard/announcements", label: "Announcements", icon: Bell },
  { to: "/dashboard/documents", label: "Important Documents", icon: FileText },
  { to: "/dashboard/career-vault", label: "Career Vault", icon: Briefcase, end: true },
  { to: "/dashboard/career-vault/jobs", label: "Jobs & Internships", icon: Search, requires: "careers", badge: NewJobsBadge },
  { to: "/dashboard/finance-vault", label: "Finance Vault", icon: Landmark },
  { to: "/dashboard/research-vault", label: "Research Vault", icon: FileSearch },
  { to: "/dashboard/doubts", label: "Doubt Forum", icon: MessagesSquare },
  { to: "/dashboard/level-up", label: "Level Up", icon: TrendingUp },
];

export const ADMIN_NAV = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard, roles: OVERVIEW_ADMIN_ROLES },
  { to: "/admin/manage-courses", label: "Courses", icon: BookOpen, roles: COURSE_ADMIN_ROLES },
  { to: "/admin/manage-users", label: "Users", icon: Users, roles: USER_VIEW_ROLES },
  { to: "/admin/manage-resources", label: "Resources", icon: FolderOpen, roles: COURSE_ADMIN_ROLES },
  { to: "/admin/manage-announcements", label: "Announcements", icon: Bell, roles: ANNOUNCEMENT_ADMIN_ROLES },
  { to: "/admin/documents", label: "Documents", icon: FileText, roles: DOCUMENTS_ADMIN_ROLES },
  { to: "/admin/manage-posts", label: "Career Vault", icon: Briefcase, roles: CAREER_ADMIN_ROLES },
  { to: "/admin/finance-vault", label: "Finance Vault", icon: Landmark, roles: FINANCE_ADMIN_ROLES },
  { to: "/admin/research-vault", label: "Research Vault", icon: FileSearch, roles: RESEARCH_ADMIN_ROLES },
  { to: "/admin/level-up", label: "Level Up", icon: TrendingUp, roles: ROADMAP_ADMIN_ROLES },
  { to: "/admin/careers/review", label: "Jobs Review", icon: ListChecks, roles: CAREER_ADMIN_ROLES, badge: ReviewCountBadge },
  { to: "/admin/careers/companies", label: "Companies", icon: Building2, roles: CAREER_ADMIN_ROLES },
  { to: "/admin/careers/ops", label: "Sources & Ops", icon: Activity, roles: CAREER_ADMIN_ROLES },
  { to: "/admin/manage-doubts", label: "Doubt Forum", icon: MessagesSquare, roles: DOUBT_ADMIN_ROLES },
];

const ADMIN_SECTION_TITLES = {
  CAREER_ADMIN: "Career Admin",
  DOCUMENTS_ADMIN: "Documents Admin",
  FINANCE_ADMIN: "Finance Admin",
  RESEARCH_ADMIN: "Research Admin",
};

export const adminSectionTitle = (role) => ADMIN_SECTION_TITLES[role] || "Admin";

// Keeps the items this role may see and whose feature gate is open.
export function visibleItems(items, role, features) {
  return items.filter((item) =>
    (!item.roles || item.roles.includes(role)) && (!item.requires || features[item.requires]));
}
