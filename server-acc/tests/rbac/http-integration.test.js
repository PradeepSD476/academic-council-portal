import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  prisma: {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    roadmap: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    roadmapSection: {
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    roadmapChapter: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    researchResource: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    facultyProfile: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
    },
    researchOpenPosition: {
      findMany: vi.fn(),
    },
    researchDiscussion: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    experience: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    comment: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    announcement: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    financeVault: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    course: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    resource: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
  getUploadSignedUrl: vi.fn(),
  getPublicUrl: vi.fn(),
  removeObject: vi.fn(),
  notifyOnNewPost: vi.fn(),
  withOpenRoles: vi.fn(async (rows) => rows),
  experienceCompanyId: vi.fn(async () => null),
  reportData: vi.fn(() => ({})),
}));

vi.mock('../../config/db.js', () => ({ default: mocks.prisma }));
vi.mock('@prisma/client', () => ({
  PrismaClient: function MockPrismaClient() {
    return mocks.prisma;
  },
}));
vi.mock('../../utils/signedUrl.js', () => ({
  getUploadSignedUrl: mocks.getUploadSignedUrl,
  getPublicUrl: mocks.getPublicUrl,
}));
vi.mock('../../config/minio.js', () => ({
  storage: { removeObject: mocks.removeObject },
  ensureBucket: vi.fn(),
}));
vi.mock('../../utils/mail/sendExperiencePost.js', () => ({
  default: mocks.notifyOnNewPost,
}));
vi.mock('../../services/careers/companies/openRoles.js', () => ({
  withOpenRoles: mocks.withOpenRoles,
}));
vi.mock('../../services/careers/companies/experienceCompany.js', () => ({
  experienceCompanyId: mocks.experienceCompanyId,
}));
vi.mock('../../services/careers/companies/seniorReports.js', () => ({
  reportData: mocks.reportData,
}));

import roadmapRoutes from '../../routes/roadmap.js';
import signedURLRoutes from '../../routes/signedURL.js';
import userRoutes from '../../routes/user.js';
import forumRoutes from '../../routes/forum.js';
import announcementRoutes from '../../routes/announcement.js';
import courseRoutes from '../../routes/course.js';
import resourceRoutes from '../../routes/resource.js';
import financeVaultRoutes from '../../routes/financeVault.js';
import researchVaultRoutes from '../../routes/researchVault/index.js';

const SECRET = 'integration-test-secret-key';

const ACADEMIC_YEAR_START = new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;

const USERS = {
  STUDENT_FRESH: { id: 10, email: 'fresh_2601cs01@iitp.ac.in', role: 'STUDENT', admissionYear: ACADEMIC_YEAR_START, displayName: 'Freshman' },
  STUDENT_SENIOR: { id: 11, email: 'senior_2301cs01@iitp.ac.in', role: 'STUDENT', admissionYear: ACADEMIC_YEAR_START - 3, displayName: 'Senior' },
  STUDENT_LEGACY_NO_YEAR: { id: 12, email: 'legacy@iitp.ac.in', role: 'STUDENT', admissionYear: null, displayName: 'Legacy User' },
  FACULTY: { id: 20, email: 'prof@iitp.ac.in', role: 'FACULTY', admissionYear: null, displayName: 'Prof' },
  SUPER_ADMIN: { id: 21, email: 'super@iitp.ac.in', role: 'SUPER_ADMIN', admissionYear: null, displayName: 'Super' },
  ANNOUNCEMENT_ADMIN: { id: 22, email: 'ann@iitp.ac.in', role: 'ANNOUNCEMENT_ADMIN', admissionYear: ACADEMIC_YEAR_START - 2, displayName: 'AnnAdmin' },
  CAREER_ADMIN: { id: 23, email: 'career@iitp.ac.in', role: 'CAREER_ADMIN', admissionYear: ACADEMIC_YEAR_START - 2, displayName: 'CareerAdmin' },
  FINANCE_ADMIN: { id: 24, email: 'fin@iitp.ac.in', role: 'FINANCE_ADMIN', admissionYear: ACADEMIC_YEAR_START - 2, displayName: 'FinanceAdmin' },
  RESEARCH_ADMIN: { id: 25, email: 'res@iitp.ac.in', role: 'RESEARCH_ADMIN', admissionYear: ACADEMIC_YEAR_START - 2, displayName: 'ResearchAdmin' },
  RESOURCE_ADMIN: { id: 26, email: 'resadmin@iitp.ac.in', role: 'RESOURCE_ADMIN', admissionYear: ACADEMIC_YEAR_START - 2, displayName: 'ResourceAdmin' },
};

let app;

function cookieFor(user) {
  const token = jwt.sign({ email: user.email }, SECRET, { expiresIn: '1h' });
  return `token=${token}`;
}

function request(path, { method = 'GET', user = null, cookie = null, body = undefined } = {}) {
  return new Promise((resolve, reject) => {
    const rawBody = body !== undefined ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    const reqSocket = new EventEmitter();
    reqSocket.remoteAddress = '127.0.0.1';
    const req = new PassThrough();
    req.url = path;
    req.originalUrl = path;
    req.method = method;
    req.headers = {
      host: '127.0.0.1',
      ...(rawBody ? { 'content-type': 'application/json', 'content-length': String(rawBody.length) } : {}),
      ...(cookie ? { cookie } : user ? { cookie: cookieFor(user) } : {}),
    };
    req.socket = reqSocket;
    req.connection = reqSocket;

    const chunks = [];
    const resSocket = new PassThrough();
    resSocket.on('data', (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    const res = new http.ServerResponse(req);
    res.assignSocket(resSocket);
    let settled = false;
    const origEnd = res.end.bind(res);
    res.end = (chunk, encoding, cb) => {
      if (settled) {
        reject(new Error('Duplicate response sent after headersSent'));
        return res;
      }
      settled = true;
      const result = origEnd(chunk, encoding, cb);
      setImmediate(() => {
        const raw = Buffer.concat(chunks).toString('utf8');
        const bodyIdx = raw.indexOf('\r\n\r\n');
        const text = bodyIdx >= 0 ? raw.slice(bodyIdx + 4) : raw;
        let json = null;
        try {
          json = JSON.parse(text);
        } catch {
          json = null;
        }
        resolve({ status: res.statusCode, headers: res.getHeaders(), body: json, text });
      });
      return result;
    };

    app(req, res, (err) => {
      if (err) reject(err);
      else resolve({ status: res.statusCode, headers: res.getHeaders(), body: null, text: '' });
    });

    setImmediate(() => {
      if (rawBody) req.push(rawBody);
      req.push(null);
    });
  });
}

beforeAll(() => {
  process.env.SECRET_KEY = SECRET;
  process.env.MINIO_BUCKET_NAME = 'acc-media';

  app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/v1', roadmapRoutes);
  app.use('/api/v1', signedURLRoutes);
  app.use('/api/v1', userRoutes);
  app.use('/api/v1', forumRoutes);
  app.use('/api/v1', announcementRoutes);
  app.use('/api/v1', courseRoutes);
  app.use('/api/v1', resourceRoutes);
  app.use('/api/v1/finance-vault', financeVaultRoutes);
  app.use('/api/v1/vault', researchVaultRoutes);
});

beforeEach(() => {
  vi.clearAllMocks();
  process.env.SECRET_KEY = SECRET;
  process.env.MINIO_BUCKET_NAME = 'acc-media';

  mocks.prisma.user.findFirst.mockImplementation(async ({ where }) => {
    const email = where?.email?.equals?.toLowerCase();
    return Object.values(USERS).find((u) => u.email.toLowerCase() === email) || null;
  });
  mocks.prisma.user.update.mockImplementation(async ({ where, data }) => ({ id: where.id, ...data }));
  mocks.getPublicUrl.mockImplementation(async ({ filePath }) => `https://cdn.example/${filePath}`);
  mocks.getUploadSignedUrl.mockImplementation(async ({ fileName, folder }) => ({
    signedURL: `https://minio.example/${folder}/${fileName}`,
    filePath: `${folder}/123-${fileName}`,
  }));
});

describe('Express 5 HTTP End-to-End RBAC & Production Compatibility', () => {
  it('returns 401 (never 500) for missing, expired, and tampered JWT cookies over HTTP', async () => {
    const missing = await request('/api/v1/users');
    expect(missing.status).toBe(401);

    const expiredToken = jwt.sign({ email: USERS.SUPER_ADMIN.email }, SECRET, { expiresIn: '-10s' });
    const expired = await request('/api/v1/users', { cookie: `token=${expiredToken}` });
    expect(expired.status).toBe(401);

    const tampered = await request('/api/v1/users', { cookie: 'token=not.a.valid.jwt' });
    expect(tampered.status).toBe(401);
  });

  it('protects Roadmap mutations and unpublished reads end-to-end', async () => {
    expect((await request('/api/v1/roadmaps', { method: 'POST', body: { title: 'Unauth' } })).status).toBe(401);
    expect((await request('/api/v1/roadmaps', { method: 'POST', user: USERS.STUDENT_FRESH, body: { title: 'Student Hack' } })).status).toBe(403);
    expect((await request('/api/v1/roadmaps', { method: 'POST', user: USERS.RESEARCH_ADMIN, body: { title: 'Non-roadmap admin' } })).status).toBe(403);

    mocks.prisma.roadmap.create.mockResolvedValue({ id: 1, title: 'DSA', slug: 'dsa', isPublished: true });
    const ok = await request('/api/v1/roadmaps', { method: 'POST', user: USERS.RESOURCE_ADMIN, body: { title: 'DSA' } });
    expect(ok.status).toBe(201);

    mocks.prisma.roadmap.findUnique.mockResolvedValue({ id: 2, slug: 'secret-draft', isPublished: false, sections: [] });
    expect((await request('/api/v1/roadmaps/secret-draft', { user: USERS.STUDENT_FRESH })).status).toBe(404);
    expect((await request('/api/v1/roadmaps/secret-draft', { user: USERS.RESEARCH_ADMIN })).status).toBe(404);
    expect((await request('/api/v1/roadmaps/secret-draft', { user: USERS.RESOURCE_ADMIN })).status).toBe(200);
  });

  it('supports academic resource uploads (.mp4, .ipynb, .tar.gz) and serves active faculty openings while hiding inactive faculty', async () => {
    for (const [filename, contentType] of [
      ['Lecture 01 (Intro).mp4', 'video/mp4'],
      ['lab_assignment.ipynb', 'application/octet-stream'],
      ['dataset.tar.gz', 'application/gzip'],
      ['solution.py', 'text/x-python'],
    ]) {
      const uploadRes = await request('/api/v1/upload/get-upload-url', {
        method: 'POST',
        user: USERS.STUDENT_FRESH,
        body: { filename, contentType, folder: 'resources' },
      });
      expect(uploadRes.status).toBe(200);
    }

    expect((await request('/api/v1/upload/get-upload-url', {
      method: 'POST',
      user: USERS.STUDENT_FRESH,
      body: { filename: 'payload.html', contentType: 'text/html', folder: 'resources' },
    })).status).toBe(400);

    // Active faculty openings succeed for anonymous and logged-in users
    mocks.prisma.facultyProfile.findUnique.mockResolvedValue({ id: 3, name: 'Dr. Rao', department: 'CSE', isActive: true });
    mocks.prisma.researchOpenPosition.findMany.mockResolvedValue([{ id: 12, title: 'ML Intern', status: 'OPEN' }]);
    const activeRes = await request('/api/v1/vault/faculty/openings/3');
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.data).toHaveLength(1);

    // Inactive faculty openings return 404 to students, 200 to RESEARCH_ADMIN
    mocks.prisma.facultyProfile.findUnique.mockResolvedValue({ id: 4, name: 'Dr. Inactive', department: 'CSE', isActive: false });
    expect((await request('/api/v1/vault/faculty/openings/4', { user: USERS.STUDENT_FRESH })).status).toBe(404);
    expect((await request('/api/v1/vault/faculty/openings/4', { user: USERS.RESEARCH_ADMIN })).status).toBe(200);
  });

  it('supports real-world filenames (Windows screenshots & parentheses) while blocking traversal & privileged folders', async () => {
    // Student uploading real-world research PDF & doubt screenshot works cleanly
    const resUpload = await request('/api/v1/upload/get-upload-url', {
      method: 'POST',
      user: USERS.STUDENT_FRESH,
      body: { filename: 'Research Paper (Final) [v2].pdf', contentType: 'application/pdf', folder: 'resources' },
    });
    expect(resUpload.status).toBe(200);
    expect(resUpload.body.filePath).toContain('resources/');

    const doubtImg = await request('/api/v1/upload/get-upload-url', {
      method: 'POST',
      user: USERS.STUDENT_FRESH,
      body: { filename: 'Screenshot (12).png', contentType: 'image/png', folder: 'doubts' },
    });
    expect(doubtImg.status).toBe(200);

    // Senior student uploading resume with parentheses works cleanly
    const seniorResume = await request('/api/v1/upload/get-upload-url', {
      method: 'POST',
      user: USERS.STUDENT_SENIOR,
      body: { filename: 'My Resume (2026).pdf', contentType: 'application/pdf', folder: 'resumes' },
    });
    expect(seniorResume.status).toBe(200);

    // Student blocked from privileged folders & legacy null-admissionYear user blocked from resumes
    expect((await request('/api/v1/upload/get-upload-url', {
      method: 'POST',
      user: USERS.STUDENT_FRESH,
      body: { filename: 'notice.pdf', contentType: 'application/pdf', folder: 'announcements' },
    })).status).toBe(403);

    expect((await request('/api/v1/upload/get-upload-url', {
      method: 'POST',
      user: USERS.STUDENT_LEGACY_NO_YEAR,
      body: { filename: 'cv.pdf', contentType: 'application/pdf', folder: 'resumes' },
    })).status).toBe(403);

    // Path traversal rejected
    expect((await request('/api/v1/upload/get-upload-url', {
      method: 'POST',
      user: USERS.SUPER_ADMIN,
      body: { filename: '../evil.pdf', contentType: 'application/pdf', folder: 'announcements' },
    })).status).toBe(400);
  });

  it('prevents FACULTY role escalation and preserves old-post 404/403 orMiddleware handling without crashing', async () => {
    expect((await request('/api/v1/users/21?newRole=SUPER_ADMIN', {
      method: 'PATCH',
      user: USERS.FACULTY,
    })).status).toBe(403);

    expect((await request('/api/v1/users/21?newRole=STUDENT', {
      method: 'PATCH',
      user: USERS.SUPER_ADMIN,
    })).status).toBe(403);

    mocks.prisma.user.findUnique.mockResolvedValue({ id: 10, role: 'STUDENT' });
    expect((await request('/api/v1/users/10?newRole=FINANCE_ADMIN', {
      method: 'PATCH',
      user: USERS.SUPER_ADMIN,
    })).status).toBe(200);

    // Non-existent post DELETE by a student returns clean 404 (not ERR_HTTP_HEADERS_SENT crash)
    mocks.prisma.experience.findUnique.mockResolvedValue(null);
    const missingPost = await request('/api/v1/posts/99999', {
      method: 'DELETE',
      user: USERS.STUDENT_SENIOR,
    });
    expect(missingPost.status).toBe(404);
  });

  it('enforces Career Vault & Research Vault visibility and preserves old user own-submission access', async () => {
    // Old published Career Vault experience remains visible to students
    mocks.prisma.experience.findMany.mockResolvedValue([
      {
        id: 1,
        title: 'Old Published Exp',
        status: 'PUBLISHED',
        uploadedById: 12,
        resumeUrl: 'resumes/old.pdf',
        uploadedBy: { id: 12, displayName: 'Legacy User' },
        company: null,
        likes: [],
        bookmarks: [],
        _count: { likes: 0, comments: 0 },
      },
    ]);
    mocks.prisma.experience.count.mockResolvedValue(1);
    const pubPosts = await request('/api/v1/posts?page=1&limit=10', { user: USERS.STUDENT_FRESH });
    expect(pubPosts.status).toBe(200);
    expect(pubPosts.body.data).toHaveLength(1);

    // Student & ANNOUNCEMENT_ADMIN cannot view DRAFT Career Vault posts or modify resumes
    expect((await request('/api/v1/posts?status=DRAFT', { user: USERS.STUDENT_FRESH })).status).toBe(403);
    expect((await request('/api/v1/posts?status=ALL', { user: USERS.ANNOUNCEMENT_ADMIN })).status).toBe(403);
    expect((await request('/api/v1/posts/1/resume', {
      method: 'PUT',
      user: USERS.ANNOUNCEMENT_ADMIN,
      body: { resumeUrl: 'resumes/x.pdf' },
    })).status).toBe(403);

    // Old user's own pending Research Vault item can still be viewed & downloaded by that owner,
    // while blocked for other students
    mocks.prisma.researchResource.findUnique.mockResolvedValue({
      id: 77,
      title: 'Old Pending Note',
      status: 'PENDING',
      uploadedById: USERS.STUDENT_LEGACY_NO_YEAR.id,
      sourceType: 'FILE',
      filePath: 'resources/old-note.pdf',
      url: null,
      meta: {},
      type: 'GUIDE',
    });
    expect((await request('/api/v1/vault/resources/77', { user: USERS.STUDENT_FRESH })).status).toBe(403);
    expect((await request('/api/v1/vault/resources/77/download', { user: USERS.STUDENT_FRESH })).status).toBe(403);
    expect((await request('/api/v1/vault/resources/77', { user: USERS.STUDENT_LEGACY_NO_YEAR })).status).toBe(200);
    expect((await request('/api/v1/vault/resources/77/download', { user: USERS.STUDENT_LEGACY_NO_YEAR })).status).toBe(302);
  });

  it('keeps Finance Vault restricted away from FACULTY while allowing FINANCE_ADMIN & SUPER_ADMIN', async () => {
    mocks.prisma.financeVault.create.mockResolvedValue({ id: 5, title: 'Merit Grant' });
    expect((await request('/api/v1/finance-vault/', {
      method: 'POST',
      user: USERS.FACULTY,
      body: { title: 'Merit Grant', description: 'Desc', category: 'GRANT' },
    })).status).toBe(403);

    expect((await request('/api/v1/finance-vault/', {
      method: 'POST',
      user: USERS.FINANCE_ADMIN,
      body: { title: 'Merit Grant', description: 'Desc', category: 'GRANT' },
    })).status).toBe(201);
  });
});
