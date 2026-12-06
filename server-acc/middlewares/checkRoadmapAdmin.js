import { ROADMAP_ADMIN_ROLES, hasRole } from '../constants/roles.js';

export const checkRoadmapAdmin = async (req, res, next) => {
  if (!req.user || !req.user.role) {
    return res.status(401).json({
      success: false,
      error: 'UNAUTHORISED',
      message: 'Not Authenticated, Login Required...',
    });
  }

  if (hasRole(req.user, ROADMAP_ADMIN_ROLES)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    error: 'FORBIDDEN',
    message: 'Access Denied: Insufficient Permissions...',
  });
};
