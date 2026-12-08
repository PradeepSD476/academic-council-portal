export const ALL_ROLES = [
  "STUDENT",
  "RESOURCE_ADMIN",
  "ANNOUNCEMENT_ADMIN",
  "SUPER_ADMIN",
  "FACULTY",
  "CAREER_ADMIN",
  "FINANCE_ADMIN",
  "RESEARCH_ADMIN",
  "DOCUMENTS_ADMIN",
];

// FACULTY can only open the overview, courses and course files.
export const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "ANNOUNCEMENT_ADMIN",
  "RESOURCE_ADMIN",
  "FACULTY",
  "CAREER_ADMIN",
  "FINANCE_ADMIN",
  "RESEARCH_ADMIN",
  "DOCUMENTS_ADMIN",
];

export const OVERVIEW_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "ANNOUNCEMENT_ADMIN",
  "RESOURCE_ADMIN",
  "FACULTY",
];

export const COURSE_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "RESOURCE_ADMIN",
  "FACULTY",
];

export const USER_VIEW_ROLES = [
  "SUPER_ADMIN",
];

export const ROLE_MANAGEMENT_ROLES = [
  "SUPER_ADMIN",
];

export const ANNOUNCEMENT_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "ANNOUNCEMENT_ADMIN",
];

export const CAREER_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "CAREER_ADMIN",
];

export const FINANCE_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "FINANCE_ADMIN",
];

export const RESEARCH_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "RESEARCH_ADMIN",
];

export const ROADMAP_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "RESOURCE_ADMIN",
];

// Manage the Important Documents section.
export const DOCUMENTS_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "DOCUMENTS_ADMIN",
];

export const DOUBT_ADMIN_ROLES = [
  "SUPER_ADMIN",
];

export const isAdminRole = (role) => ADMIN_ROLES.includes(role);

// Faculty who signed up themselves wait here until a super admin approves them.
export const PENDING_FACULTY = "PENDING_FACULTY";
export const PENDING_APPROVAL_PATH = "/pending-approval";

export const getRoleDefaultPath = (role) => {
  if (role === PENDING_FACULTY) return PENDING_APPROVAL_PATH;
  if (role === "RESEARCH_ADMIN") return "/admin/research-vault";
  if (role === "FINANCE_ADMIN") return "/admin/finance-vault";
  if (role === "CAREER_ADMIN") return "/admin/manage-posts";
  if (role === "DOCUMENTS_ADMIN") return "/admin/documents";
  if (OVERVIEW_ADMIN_ROLES.includes(role)) return "/admin/dashboard";
  return "/dashboard/courses";
};

const ADMIN_ROUTE_RULES = [
  { prefix: "/admin/dashboard", roles: OVERVIEW_ADMIN_ROLES },
  { prefix: "/admin/manage-courses", roles: COURSE_ADMIN_ROLES },
  { prefix: "/admin/manage-resources", roles: COURSE_ADMIN_ROLES },
  { prefix: "/admin/manage-users", roles: USER_VIEW_ROLES },
  { prefix: "/admin/manage-announcements", roles: ANNOUNCEMENT_ADMIN_ROLES },
  { prefix: "/admin/manage-posts", roles: CAREER_ADMIN_ROLES },
  { prefix: "/admin/editor", roles: CAREER_ADMIN_ROLES },
  { prefix: "/admin/careers", roles: CAREER_ADMIN_ROLES },
  { prefix: "/admin/finance-vault", roles: FINANCE_ADMIN_ROLES },
  { prefix: "/admin/research-vault", roles: RESEARCH_ADMIN_ROLES },
  { prefix: "/admin/level-up", roles: ROADMAP_ADMIN_ROLES },
  { prefix: "/admin/manage-doubts", roles: DOUBT_ADMIN_ROLES },
  { prefix: "/admin/documents", roles: DOCUMENTS_ADMIN_ROLES },
];

export const canAccessAdminPath = (role, pathname) => {
  if (!pathname || !pathname.startsWith("/admin")) return true;
  if (pathname === "/admin" || pathname === "/admin/") return isAdminRole(role);
  const rule = ADMIN_ROUTE_RULES.find((item) => pathname.startsWith(item.prefix));
  return rule ? rule.roles.includes(role) : isAdminRole(role);
};
