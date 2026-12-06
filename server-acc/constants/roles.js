export const ALL_ROLES = [
  'STUDENT',
  'RESOURCE_ADMIN',
  'ANNOUNCEMENT_ADMIN',
  'SUPER_ADMIN',
  'FACULTY',
  'CAREER_ADMIN',
  'FINANCE_ADMIN',
  'RESEARCH_ADMIN',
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
  'FACULTY',
];

export const RESOURCE_ADMIN_ROLES = [
  'RESOURCE_ADMIN',
  'SUPER_ADMIN',
  'FACULTY',
];

export const CAREER_ADMIN_ROLES = [
  'CAREER_ADMIN',
  'SUPER_ADMIN',
  'FACULTY',
];

export const FINANCE_ADMIN_ROLES = [
  'FINANCE_ADMIN',
  'SUPER_ADMIN',
];

export const RESEARCH_ADMIN_ROLES = [
  'RESEARCH_ADMIN',
  'SUPER_ADMIN',
  'FACULTY',
];

export const ROADMAP_ADMIN_ROLES = [
  'SUPER_ADMIN',
  'ANNOUNCEMENT_ADMIN',
  'RESOURCE_ADMIN',
  'FACULTY',
  'CAREER_ADMIN',
  'FINANCE_ADMIN',
  'RESEARCH_ADMIN',
];

export const USER_VIEW_ROLES = [
  'SUPER_ADMIN',
  'FACULTY',
];

export const ROLE_MANAGEMENT_ROLES = [
  'SUPER_ADMIN',
];

export const hasRole = (user, allowedRoles) =>
  Boolean(user && user.role && allowedRoles.includes(user.role));
