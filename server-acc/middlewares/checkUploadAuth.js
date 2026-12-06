import {
  ALL_ROLES,
  ANNOUNCEMENT_ADMIN_ROLES,
  CAREER_ADMIN_ROLES,
  ROADMAP_ADMIN_ROLES,
  hasRole,
} from '../constants/roles.js';

const FOLDER_NAME_REGEX = /^[a-z0-9_-]+$/i;
const CONTROL_CHARS_REGEX = /[\x00-\x1f\x7f]/;

const isSeniorStudentForCareerPost = (user) => {
  if (!user || !Number.isInteger(user.admissionYear)) return false;
  const now = new Date();
  const academicYearStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return academicYearStart - user.admissionYear + 1 > 2;
};

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp',
  'application/octet-stream',
]);

const DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/csv',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
]);

const RESOURCE_ALLOWED_EXTENSIONS = new Set([
  'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', 'txt', 'md',
  'jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'bmp', 'zip',
]);

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'bmp']);

export const UPLOAD_FOLDER_POLICIES = {
  announcements: {
    authorize: (user) => hasRole(user, ANNOUNCEMENT_ADMIN_ROLES),
    allowedMimes: new Set([...IMAGE_MIME_TYPES, ...DOCUMENT_MIME_TYPES]),
    allowedExts: RESOURCE_ALLOWED_EXTENSIONS,
  },
  roadmap_images: {
    authorize: (user) => hasRole(user, ROADMAP_ADMIN_ROLES),
    allowedMimes: IMAGE_MIME_TYPES,
    allowedExts: IMAGE_EXTENSIONS,
  },
  resources: {
    authorize: (user) => hasRole(user, ALL_ROLES),
    allowedMimes: new Set([...IMAGE_MIME_TYPES, ...DOCUMENT_MIME_TYPES]),
    allowedExts: RESOURCE_ALLOWED_EXTENSIONS,
  },
  resumes: {
    authorize: (user) => hasRole(user, CAREER_ADMIN_ROLES) || isSeniorStudentForCareerPost(user),
    allowedMimes: new Set(['application/pdf', 'application/octet-stream']),
    allowedExts: new Set(['pdf']),
  },
  doubts: {
    authorize: (user) => hasRole(user, ALL_ROLES),
    allowedMimes: IMAGE_MIME_TYPES,
    allowedExts: IMAGE_EXTENSIONS,
  },
};

export function sanitizeUploadParams({ filename, folder, contentType }) {
  if (typeof folder !== 'string' || !folder.trim()) {
    return { error: 'Missing upload folder.', status: 400 };
  }
  const normalizedFolder = folder.trim();
  if (
    !FOLDER_NAME_REGEX.test(normalizedFolder) ||
    !Object.prototype.hasOwnProperty.call(UPLOAD_FOLDER_POLICIES, normalizedFolder)
  ) {
    return { error: 'Upload folder is not permitted.', status: 403 };
  }

  if (typeof filename !== 'string' || !filename.trim()) {
    return { error: 'Missing filename.', status: 400 };
  }
  const cleanName = filename.trim();
  if (
    cleanName.includes('/') ||
    cleanName.includes('\\') ||
    cleanName.includes('..') ||
    CONTROL_CHARS_REGEX.test(cleanName) ||
    cleanName.startsWith('.') ||
    cleanName.length > 200
  ) {
    return { error: 'Invalid filename.', status: 400 };
  }

  const sanitizedFilename = cleanName.replace(/[^a-zA-Z0-9._()[\] -]+/g, '_');
  const ext = sanitizedFilename.includes('.') ? sanitizedFilename.split('.').pop().toLowerCase() : '';
  const policy = UPLOAD_FOLDER_POLICIES[normalizedFolder];
  if (!ext || !policy.allowedExts.has(ext)) {
    return { error: 'File type is not permitted for this upload folder.', status: 400 };
  }

  const resolvedType = (typeof contentType === 'string' && contentType.trim())
    ? contentType.trim().toLowerCase()
    : 'application/octet-stream';
  if (!policy.allowedMimes.has(resolvedType)) {
    return { error: 'Content type is not permitted for this upload folder.', status: 400 };
  }

  return {
    folder: normalizedFolder,
    filename: sanitizedFilename,
    contentType: resolvedType,
    policy,
  };
}

export const checkUploadAuth = (req, res, next) => {
  if (!req.user || !req.user.role) {
    return res.status(401).json({
      success: false,
      error: 'UNAUTHORISED',
      message: 'Not Authenticated, Login Required...',
    });
  }

  const result = sanitizeUploadParams(req.body || {});
  if (result.error) {
    return res.status(result.status).json({
      success: false,
      error: result.status === 403 ? 'FORBIDDEN' : 'BadRequest',
      message: result.error,
    });
  }

  if (!result.policy.authorize(req.user)) {
    return res.status(403).json({
      success: false,
      error: 'FORBIDDEN',
      message: 'Access Denied: Insufficient Permissions for this upload destination.',
    });
  }

  req.validatedUpload = {
    folder: result.folder,
    filename: result.filename,
    contentType: result.contentType,
  };
  return next();
};
