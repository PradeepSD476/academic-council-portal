import { DOCUMENTS_ADMIN_ROLES, hasRole } from '../constants/roles.js';

// Only documents admins and super admins may add, edit or delete Important Documents.
export const checkDocumentsAdmin = (req, res, next) => {
  if (!req.user || !req.user.role) {
    return res.status(401).json({
      success: false,
      error: 'UNAUTHORISED',
      message: 'Not Authenticated, Login Required...',
    });
  }
  if (!hasRole(req.user, DOCUMENTS_ADMIN_ROLES)) {
    return res.status(403).json({
      success: false,
      error: 'FORBIDDEN',
      message: 'Access Denied: Insufficient Permissions...',
    });
  }
  return next();
};
