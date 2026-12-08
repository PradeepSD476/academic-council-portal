// FACULTY can only reach the overview, courses and course files (RESOURCE_ADMIN_ROLES, ADMIN_ROLES).
export const ALL_ROLES = [
  'STUDENT',
  'RESOURCE_ADMIN',
  'ANNOUNCEMENT_ADMIN',
  'SUPER_ADMIN',
  'FACULTY',
  'CAREER_ADMIN',
  'FINANCE_ADMIN',
  'RESEARCH_ADMIN',
  'DOCUMENTS_ADMIN',
];

export const ADMIN_ROLES = [
  'RESOURCE_ADMIN',
  'ANNOUNCEMENT_ADMIN',
  'SUPER_ADMIN',
  'FACULTY',
];

export const ANNOUNCEMENT_ADMIN_ROLES = [
  'ANNOUNCEMENT_ADMIN',
  'SUPER_ADMIN',
];

export const RESOURCE_ADMIN_ROLES = [
  'RESOURCE_ADMIN',
  'SUPER_ADMIN',
  'FACULTY',
];

export const CAREER_ADMIN_ROLES = [
  'CAREER_ADMIN',
  'SUPER_ADMIN',
];

export const FINANCE_ADMIN_ROLES = [
  'FINANCE_ADMIN',
  'SUPER_ADMIN',
];

export const RESEARCH_ADMIN_ROLES = [
  'RESEARCH_ADMIN',
  'SUPER_ADMIN',
];

export const ROADMAP_ADMIN_ROLES = [
  'SUPER_ADMIN',
  'RESOURCE_ADMIN',
];

// Manage the Important Documents section (curricula, calendars, timetables, formats).
export const DOCUMENTS_ADMIN_ROLES = [
  'DOCUMENTS_ADMIN',
  'SUPER_ADMIN',
];

export const USER_VIEW_ROLES = [
  'SUPER_ADMIN',
];

export const ROLE_MANAGEMENT_ROLES = [
  'SUPER_ADMIN',
];

export const hasRole = (user, allowedRoles) =>
  Boolean(user && user.role && allowedRoles.includes(user.role));
