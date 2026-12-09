// Where a user's read-only profile lives. Admins stay in /admin; everyone else uses /dashboard.
export const profilePath = (userId, pathname = "") =>
  `${pathname.startsWith("/admin") ? "/admin" : "/dashboard"}/users/${userId}`;
