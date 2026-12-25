import { describe, it, expect, vi, beforeEach } from 'vitest';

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
    roadmapChapter: {
      findUnique: vi.fn(),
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
    researchDiscussion: {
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
    },
    comment: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    announcement: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    financeVault: {
      create: vi.fn(),
      update: vi.fn(),
    },
  },
  jwtVerify: vi.fn(),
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
vi.mock('jsonwebtoken', () => ({
  default: { verify: mocks.jwtVerify },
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

import { checkAuth } from '../../middlewares/checkAuth.js';
import { checkAdmin } from '../../middlewares/checkAdmin.js';
import { checkAnnouncementAdmin } from '../../middlewares/checkAnnouncementAdmin.js';
import { checkResourceAdmin } from '../../middlewares/checkResourceAdmin.js';
import { checkSuperAdmin, checkOnlySuperAdmin } from '../../middlewares/checkSuperAdmin.js';
import { checkFinanceAdmin } from '../../middlewares/checkFinanceAdmin.js';
import { checkResearchAdmin } from '../../middlewares/checkResearchAdmin.js';
import { checkRoadmapAdmin } from '../../middlewares/checkRoadmapAdmin.js';
import { requireCareerAdmin } from '../../middlewares/careers/requireCareerAdmin.js';
import { checkDoubtAdmin } from '../../middlewares/checkDoubtAdmin.js';
import { checkDocumentsAdmin } from '../../middlewares/checkDocumentsAdmin.js';
import { checkUploadAuth } from '../../middlewares/checkUploadAuth.js';
import signedURL from '../../controllers/uploadController.js';
import { changeRole } from '../../controllers/userController.js';
import { getAllRoadmaps, getRoadmapBySlug, createRoadmap } from '../../controllers/roadmapController.js';
import {
  getResearchResources,
  getResearchResourceById,
  submitResearchResource,
  createResearchResource,
  downloadResearchResourceHandler,
  setResearchResourceStatus,
} from '../../controllers/researchVault/resourceController.js';
import { getFacultyProfiles, getFacultyProfileById } from '../../controllers/researchVault/facultyController.js';
import {
  updateResearchDiscussion,
  deleteResearchDiscussion,
  acceptResearchDiscussionReply,
  deleteExperienceComment,
} from '../../controllers/researchVault/discussionController.js';
import {
  getAllPosts,
  addpost,
  editPost,
  deleteComment,
  addOrUpdateResume,
} from '../../controllers/ForumController.js';
import { editAnnouncement } from '../../controllers/announcementController.js';
import { createOpportunity } from '../../controllers/financeVault.js';
import roadmapRouter from '../../routes/roadmap.js';
import signedUrlRouter from '../../routes/signedURL.js';
import userRouter from '../../routes/user.js';
import forumRouter from '../../routes/forum.js';
import {
  CAREER_ADMIN_ROLES as FE_CAREER_ROLES,
  getRoleDefaultPath,
  canAccessAdminPath,
} from '../../../client-acc/src/config/roles.js';

function makeRes() {
  return {
    code: 200,
    body: null,
    redirectedTo: null,
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    redirect(url) {
      this.code = 302;
      this.redirectedTo = url;
      return this;
    },
  };
}

async function runChain(middlewares, req) {
  const res = makeRes();
  let index = 0;
  let lastErr = null;
  async function next(err) {
    if (err) {
      lastErr = err;
      return;
    }
    const fn = middlewares[index++];
    if (!fn) return;
    await fn(req, res, next);
  }
  await next();
  return { res, err: lastErr };
}

function getRouteStack(router, method, path) {
  const layer = router.stack.find(
    (entry) => entry.route && entry.route.path === path && entry.route.methods[method]
  );
  if (!layer) throw new Error(`Route not found: ${method.toUpperCase()} ${path}`);
  return layer.route.stack.map((s) => s.handle);
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.SECRET_KEY = 'test-secret';
  process.env.MINIO_BUCKET_NAME = 'acc-media';
  mocks.getPublicUrl.mockImplementation(async ({ filePath }) => `https://cdn.example/${filePath}`);
  mocks.getUploadSignedUrl.mockImplementation(async ({ fileName, folder }) => ({
    signedURL: `https://minio.example/${folder}/${fileName}`,
    filePath: `${folder}/123-${fileName}`,
  }));
});

describe('JWT authentication middleware (checkAuth)', () => {
  it('returns 401 when token cookie is missing', async () => {
    const req = { cookies: {} };
    const { res } = await runChain([checkAuth], req);
    expect(res.code).toBe(401);
  });

  it('returns 401 (not 500) on expired JWT', async () => {
    const expiredErr = Object.assign(new Error('jwt expired'), { name: 'TokenExpiredError' });
    mocks.jwtVerify.mockImplementation(() => { throw expiredErr; });
    const req = { cookies: { token: 'expired.jwt' } };
    const { res } = await runChain([checkAuth], req);
    expect(res.code).toBe(401);
    expect(res.body.error).toBe('UNAUTHORISED');
  });

  it('returns 401 (not 500) on malformed/invalid JWT', async () => {
    const jwtErr = Object.assign(new Error('invalid signature'), { name: 'JsonWebTokenError' });
    mocks.jwtVerify.mockImplementation(() => { throw jwtErr; });
    const req = { cookies: { token: 'bad.jwt' } };
    const { res } = await runChain([checkAuth], req);
    expect(res.code).toBe(401);
    expect(res.body.error).toBe('UNAUTHORISED');
  });
});

describe('Role middleware isolation & defensive null-user checks', () => {
  it.each([
    ['checkAdmin', checkAdmin],
    ['checkAnnouncementAdmin', checkAnnouncementAdmin],
    ['checkResourceAdmin', checkResourceAdmin],
    ['checkSuperAdmin', checkSuperAdmin],
    ['checkOnlySuperAdmin', checkOnlySuperAdmin],
    ['checkFinanceAdmin', checkFinanceAdmin],
    ['checkResearchAdmin', checkResearchAdmin],
    ['checkRoadmapAdmin', checkRoadmapAdmin],
    ['checkDocumentsAdmin', checkDocumentsAdmin],
  ])('%s rejects missing req.user with 401 instead of 500', async (_name, mw) => {
    const { res } = await runChain([mw], {});
    expect(res.code).toBe(401);
  });

  it('enforces strict role allowlists across admin middlewares', async () => {
    expect((await runChain([checkFinanceAdmin], { user: { role: 'FACULTY' } })).res.code).toBe(403);
    expect((await runChain([checkFinanceAdmin], { user: { role: 'FINANCE_ADMIN' } })).res.code).toBe(200);
    expect((await runChain([requireCareerAdmin], { user: { role: 'ANNOUNCEMENT_ADMIN' } })).res.code).toBe(403);
    expect((await runChain([requireCareerAdmin], { user: { role: 'CAREER_ADMIN' } })).res.code).toBe(200);
    expect((await runChain([checkDoubtAdmin], { user: { role: 'RESEARCH_ADMIN' } })).res.code).toBe(403);
    expect((await runChain([checkDoubtAdmin], { user: { role: 'FACULTY' } })).res.code).toBe(403);
    expect((await runChain([checkDoubtAdmin], { user: { role: 'SUPER_ADMIN' } })).res.code).toBe(200);
    // FACULTY only manages courses and course files.
    expect((await runChain([requireCareerAdmin], { user: { role: 'FACULTY' } })).res.code).toBe(403);
    expect((await runChain([checkResearchAdmin], { user: { role: 'FACULTY' } })).res.code).toBe(403);
    expect((await runChain([checkResourceAdmin], { user: { role: 'FACULTY' } })).res.code).toBe(200);
    expect((await runChain([checkAdmin], { user: { role: 'FACULTY' } })).res.code).toBe(200);
    // Faculty waiting for approval get nothing.
    for (const mw of [checkAdmin, checkResourceAdmin, checkResearchAdmin, requireCareerAdmin, checkDoubtAdmin, checkFinanceAdmin]) {
      expect((await runChain([mw], { user: { role: 'PENDING_FACULTY' } })).res.code).toBe(403);
    }
    expect((await runChain([checkResearchAdmin], { user: { role: 'STUDENT' } })).res.code).toBe(403);
    expect((await runChain([checkResearchAdmin], { user: { role: 'RESEARCH_ADMIN' } })).res.code).toBe(200);
    // Important Documents: only documents admins and super admins can change them.
    for (const role of ['DOCUMENTS_ADMIN', 'SUPER_ADMIN']) {
      expect((await runChain([checkDocumentsAdmin], { user: { role } })).res.code).toBe(200);
    }
    for (const role of ['STUDENT', 'FACULTY', 'ANNOUNCEMENT_ADMIN', 'RESOURCE_ADMIN', 'PENDING_FACULTY']) {
      expect((await runChain([checkDocumentsAdmin], { user: { role } })).res.code).toBe(403);
    }
    // ...and a documents admin gets nothing else.
    for (const mw of [checkAdmin, checkResourceAdmin, checkAnnouncementAdmin, checkResearchAdmin, requireCareerAdmin, checkDoubtAdmin, checkFinanceAdmin]) {
      expect((await runChain([mw], { user: { role: 'DOCUMENTS_ADMIN' } })).res.code).toBe(403);
    }
  });
});

describe('Level Up Roadmap RBAC (routes/roadmap.js & roadmapController.js)', () => {
  const roadmapPostChain = getRouteStack(roadmapRouter, 'post', '/roadmaps');

  it('denies unauthenticated user with 401 on roadmap mutation', async () => {
    const { res } = await runChain(roadmapPostChain, { cookies: {}, body: { title: 'Test' } });
    expect(res.code).toBe(401);
    expect(mocks.prisma.roadmap.create).not.toHaveBeenCalled();
  });

  it('denies STUDENT with 403 on roadmap mutation', async () => {
    mocks.jwtVerify.mockReturnValue({ email: 'student@iitp.ac.in' });
    mocks.prisma.user.findFirst.mockResolvedValue({ id: 10, role: 'STUDENT', email: 'student@iitp.ac.in' });
    mocks.prisma.user.update.mockResolvedValue({});
    const { res } = await runChain(roadmapPostChain, {
      cookies: { token: 'ok' },
      body: { title: 'Hacked Roadmap' },
    });
    expect(res.code).toBe(403);
    expect(mocks.prisma.roadmap.create).not.toHaveBeenCalled();
  });

  it('allows authorized roadmap admin (RESOURCE_ADMIN/SUPER_ADMIN) to create roadmap and blocks non-roadmap admins', async () => {
    mocks.jwtVerify.mockReturnValue({ email: 'resadmin@iitp.ac.in' });
    mocks.prisma.user.findFirst.mockResolvedValue({ id: 2, role: 'RESOURCE_ADMIN', email: 'resadmin@iitp.ac.in' });
    mocks.prisma.user.update.mockResolvedValue({});
    mocks.prisma.roadmap.create.mockResolvedValue({ id: 1, title: 'ML Path', slug: 'ml-path' });
    const { res } = await runChain(roadmapPostChain, {
      cookies: { token: 'ok' },
      body: { title: 'ML Path' },
    });
    expect(res.code).toBe(201);
    expect(mocks.prisma.roadmap.create).toHaveBeenCalledTimes(1);

    mocks.prisma.user.findFirst.mockResolvedValue({ id: 8, role: 'RESEARCH_ADMIN', email: 'research@iitp.ac.in' });
    const blocked = await runChain(roadmapPostChain, {
      cookies: { token: 'ok' },
      body: { title: 'Blocked Path' },
    });
    expect(blocked.res.code).toBe(403);
  });

  it('hides unpublished roadmaps from students and unauthenticated users', async () => {
    mocks.prisma.roadmap.findMany.mockResolvedValue([]);
    await runChain([getAllRoadmaps], { user: { id: 10, role: 'STUDENT' } });
    expect(mocks.prisma.roadmap.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isPublished: true } })
    );

    mocks.prisma.roadmap.findUnique.mockResolvedValue({ id: 5, slug: 'draft', isPublished: false, sections: [] });
    const slugRes = await runChain([getRoadmapBySlug], {
      params: { slug: 'draft' },
      user: { id: 10, role: 'STUDENT' },
    });
    expect(slugRes.res.code).toBe(404);
  });

  it('exposes handler middleware on all 9 roadmap mutation routes', () => {
    const mutations = [
      ['post', '/roadmaps'],
      ['put', '/roadmaps/:id'],
      ['delete', '/roadmaps/:id'],
      ['post', '/roadmaps/sections'],
      ['put', '/roadmaps/sections/:id'],
      ['delete', '/roadmaps/sections/:id'],
      ['post', '/roadmaps/chapters'],
      ['put', '/roadmaps/chapters/:id'],
      ['delete', '/roadmaps/chapters/:id'],
    ];
    for (const [method, path] of mutations) {
      const stack = getRouteStack(roadmapRouter, method, path);
      expect(stack).toContain(checkAuth);
      expect(stack).toContain(checkRoadmapAdmin);
    }
  });
});

describe('Signed URL & MinIO upload authorization (routes/signedURL.js & checkUploadAuth)', () => {
  const uploadChain = getRouteStack(signedUrlRouter, 'post', '/upload/get-upload-url');

  it('denies unauthenticated upload URL requests with 401', async () => {
    const { res } = await runChain(uploadChain, { cookies: {}, body: { filename: 'a.pdf', folder: 'resources' } });
    expect(res.code).toBe(401);
  });

  it('blocks STUDENT from privileged folders, arbitrary folders, and path traversal', async () => {
    const now = new Date();
    const currentAcademicYearStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
    mocks.jwtVerify.mockReturnValue({ email: 's@iitp.ac.in' });
    mocks.prisma.user.findFirst.mockResolvedValue({ id: 5, role: 'STUDENT', admissionYear: currentAcademicYearStart });
    mocks.prisma.user.update.mockResolvedValue({});

    for (const [badBody, expectedStatus] of [
      [{ filename: 'notice.pdf', contentType: 'application/pdf', folder: 'announcements' }, 403],
      [{ filename: 'img.png', contentType: 'image/png', folder: 'roadmap_images' }, 403],
      [{ filename: 'x.png', contentType: 'image/png', folder: 'profile-photos/1' }, 403],
      [{ filename: 'x.png', contentType: 'image/png', folder: '../announcements' }, 403],
      [{ filename: 'x.png', contentType: 'image/png', folder: 'uploads' }, 403],
      [{ filename: '../../evil.pdf', contentType: 'application/pdf', folder: 'resources' }, 400],
      [{ filename: 'xss.html', contentType: 'text/html', folder: 'resources' }, 400],
      [{ filename: 'icon.svg', contentType: 'image/svg+xml', folder: 'resources' }, 400],
      [{ filename: 'cv.pdf', contentType: 'application/pdf', folder: 'resumes' }, 403], // first-year student -> not senior
    ]) {
      const { res } = await runChain(uploadChain, { cookies: { token: 'ok' }, body: badBody });
      expect(res.code).toBe(expectedStatus);
    }
    expect(mocks.getUploadSignedUrl).not.toHaveBeenCalled();
  });

  it('blocks unauthorized admin roles from other folders (e.g. FINANCE_ADMIN -> announcements)', async () => {
    const { res } = await runChain([checkUploadAuth, signedURL], {
      user: { id: 9, role: 'FINANCE_ADMIN' },
      body: { filename: 'notice.pdf', contentType: 'application/pdf', folder: 'announcements' },
    });
    expect(res.code).toBe(403);
  });

  it('allows authorized roles for their approved folders', async () => {
    const ann = await runChain([checkUploadAuth, signedURL], {
      user: { id: 3, role: 'ANNOUNCEMENT_ADMIN' },
      body: { filename: 'notice.pdf', contentType: 'application/pdf', folder: 'announcements' },
    });
    expect(ann.res.code).toBe(200);
    expect(ann.res.body.filePath).toContain('announcements/');

    const stuResearch = await runChain([checkUploadAuth, signedURL], {
      user: { id: 4, role: 'STUDENT', admissionYear: 2026 },
      body: { filename: 'paper.pdf', contentType: 'application/pdf', folder: 'resources' },
    });
    expect(stuResearch.res.code).toBe(200);
  });

  it('lets only documents admins and super admins upload to the documents folder', async () => {
    const body = { filename: 'curriculum.pdf', contentType: 'application/pdf', folder: 'documents' };
    for (const role of ['DOCUMENTS_ADMIN', 'SUPER_ADMIN']) {
      const { res } = await runChain([checkUploadAuth, signedURL], { user: { id: 5, role }, body });
      expect(res.code).toBe(200);
      expect(res.body.filePath).toContain('documents/');
    }
    for (const role of ['STUDENT', 'FACULTY', 'ANNOUNCEMENT_ADMIN']) {
      const { res } = await runChain([checkUploadAuth, signedURL], { user: { id: 6, role }, body });
      expect(res.code).toBe(403);
    }
    const announcement = await runChain([checkUploadAuth, signedURL], {
      user: { id: 5, role: 'DOCUMENTS_ADMIN' },
      body: { filename: 'notice.pdf', contentType: 'application/pdf', folder: 'announcements' },
    });
    expect(announcement.res.code).toBe(403);
  });
});

describe('User role management & privilege escalation protection (routes/user.js & userController)', () => {
  const patchUserChain = getRouteStack(userRouter, 'patch', '/users/:id');

  it('denies unauthenticated and STUDENT callers', async () => {
    expect((await runChain(patchUserChain, { cookies: {}, params: { id: '2' }, query: { newRole: 'SUPER_ADMIN' } })).res.code).toBe(401);

    mocks.jwtVerify.mockReturnValue({ email: 's@iitp.ac.in' });
    mocks.prisma.user.findFirst.mockResolvedValue({ id: 1, role: 'STUDENT' });
    mocks.prisma.user.update.mockResolvedValue({});
    expect((await runChain(patchUserChain, { cookies: { token: 'ok' }, params: { id: '2' }, query: { newRole: 'SUPER_ADMIN' } })).res.code).toBe(403);
  });

  it('prevents FACULTY from assigning SUPER_ADMIN or changing any user role', async () => {
    mocks.jwtVerify.mockReturnValue({ email: 'fac@iitp.ac.in' });
    mocks.prisma.user.findFirst.mockResolvedValue({ id: 2, role: 'FACULTY' });
    mocks.prisma.user.update.mockResolvedValue({});
    const routeRes = await runChain(patchUserChain, {
      cookies: { token: 'ok' },
      params: { id: '2' },
      query: { newRole: 'SUPER_ADMIN' },
    });
    expect(routeRes.res.code).toBe(403);

    const directRes = await runChain([changeRole], {
      user: { id: 2, role: 'FACULTY' },
      params: { id: '5' },
      query: { newRole: 'SUPER_ADMIN' },
    });
    expect(directRes.res.code).toBe(403);
    // checkAuth may record lastseen (throttled to once per 5 minutes), but no role is ever written.
    expect(mocks.prisma.user.update.mock.calls.some(([arg]) => 'role' in (arg?.data || {}))).toBe(false);
  });

  it('prevents SUPER_ADMIN self-modification and rejects invalid enum roles', async () => {
    const selfRes = await runChain([changeRole], {
      user: { id: 1, role: 'SUPER_ADMIN' },
      params: { id: '1' },
      query: { newRole: 'STUDENT' },
    });
    expect(selfRes.res.code).toBe(403);

    const invalidRes = await runChain([changeRole], {
      user: { id: 1, role: 'SUPER_ADMIN' },
      params: { id: '5' },
      query: { newRole: 'GOD_MODE' },
    });
    expect(invalidRes.res.code).toBe(400);
  });

  it('allows SUPER_ADMIN to update another user to a valid role', async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ id: 5, role: 'STUDENT' });
    mocks.prisma.user.update.mockResolvedValue({ id: 5, role: 'RESEARCH_ADMIN' });
    const res = await runChain([changeRole], {
      user: { id: 1, role: 'SUPER_ADMIN' },
      params: { id: '5' },
      query: { newRole: 'RESEARCH_ADMIN' },
    });
    expect(res.res.code).toBe(200);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({ where: { id: 5 }, data: { role: 'RESEARCH_ADMIN' } });
  });
});

describe('Research Vault self-approval, visibility & moderation RBAC', () => {
  it('ignores student-supplied status=APPROVED and isDirectAdminCreate=true on submit', async () => {
    mocks.prisma.researchResource.create.mockImplementation(async ({ data }) => ({ id: 11, ...data }));
    const { res } = await runChain([submitResearchResource], {
      user: { id: 22, role: 'STUDENT' },
      body: {
        title: 'Bypass Attempt',
        type: 'GUIDE',
        url: 'https://example.com',
        status: 'APPROVED',
        isDirectAdminCreate: true,
      },
    });
    expect(res.code).toBe(201);
    const createdData = mocks.prisma.researchResource.create.mock.calls[0][0].data;
    expect(createdData.status).toBe('PENDING');
    expect(createdData.approvedById).toBeNull();
  });

  it('denies non-Research-Admin on createResearchResource and setResearchResourceStatus', async () => {
    const createRes = await runChain([createResearchResource], {
      user: { id: 3, role: 'FINANCE_ADMIN' },
      body: { title: 'Test', type: 'GUIDE', url: 'https://example.com' },
    });
    expect(createRes.res.code).toBe(403);

    const modRes = await runChain([setResearchResourceStatus], {
      user: { id: 3, role: 'STUDENT' },
      params: { id: '11' },
      body: { status: 'APPROVED' },
    });
    expect(modRes.res.code).toBe(403);
  });

  it('allows RESEARCH_ADMIN to approve pending submissions', async () => {
    mocks.prisma.researchResource.findUnique.mockResolvedValue({ id: 11, sourceType: 'LINK' });
    mocks.prisma.researchResource.update.mockResolvedValue({ id: 11, status: 'APPROVED', filePath: null });
    const { res } = await runChain([setResearchResourceStatus], {
      user: { id: 7, role: 'RESEARCH_ADMIN' },
      params: { id: '11' },
      body: { status: 'APPROVED' },
    });
    expect(res.code).toBe(200);
    expect(mocks.prisma.researchResource.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'APPROVED', approvedById: 7 }) })
    );
  });

  it('blocks unauthenticated and STUDENT users from PENDING/REJECTED lists, by-ID details, and downloads', async () => {
    const listAnon = await runChain([getResearchResources], { query: { status: 'PENDING' } });
    expect(listAnon.res.code).toBe(401);

    const listStu = await runChain([getResearchResources], {
      user: { id: 5, role: 'STUDENT' },
      query: { status: 'ALL' },
    });
    expect(listStu.res.code).toBe(403);

    mocks.prisma.researchResource.findUnique.mockResolvedValue({
      id: 15,
      status: 'PENDING',
      uploadedById: 99,
      sourceType: 'FILE',
      filePath: 'resources/secret.pdf',
    });

    const detailOther = await runChain([getResearchResourceById], {
      params: { id: '15' },
      user: { id: 5, role: 'STUDENT' },
    });
    expect(detailOther.res.code).toBe(403);

    const dlOther = await runChain([downloadResearchResourceHandler], {
      params: { id: '15' },
      user: { id: 5, role: 'STUDENT' },
    });
    expect(dlOther.res.code).toBe(403);

    const dlOwner = await runChain([downloadResearchResourceHandler], {
      params: { id: '15' },
      user: { id: 99, role: 'STUDENT' },
    });
    expect(dlOwner.res.code).toBe(302);
  });

  it('blocks non-admins from querying inactive faculty profiles', async () => {
    const res = await runChain([getFacultyProfiles], {
      user: { id: 5, role: 'STUDENT' },
      query: { isActive: 'false' },
    });
    expect(res.res.code).toBe(403);

    mocks.prisma.facultyProfile.findUnique.mockResolvedValue({ id: 3, isActive: false });
    const byId = await runChain([getFacultyProfileById], {
      params: { id: '3' },
      user: { id: 5, role: 'STUDENT' },
    });
    expect(byId.res.code).toBe(404);
  });

  it('allows RESEARCH_ADMIN (not FACULTY) in Research Vault discussion moderation and protects reply acceptance', async () => {
    mocks.prisma.researchDiscussion.findUnique
      .mockResolvedValueOnce({ id: 20, authorId: 99, parentId: null })
      .mockResolvedValueOnce({ id: 21, parentId: 20 });

    const stuAccept = await runChain([acceptResearchDiscussionReply], {
      user: { id: 5, role: 'STUDENT' },
      params: { id: '20', replyId: '21' },
    });
    expect(stuAccept.res.code).toBe(403);

    mocks.prisma.researchDiscussion.findUnique
      .mockResolvedValueOnce({ id: 20, authorId: 99, parentId: null })
      .mockResolvedValueOnce({ id: 21, parentId: 20 });
    const facultyAccept = await runChain([acceptResearchDiscussionReply], {
      user: { id: 2, role: 'FACULTY' },
      params: { id: '20', replyId: '21' },
    });
    expect(facultyAccept.res.code).toBe(403);

    mocks.prisma.researchDiscussion.findUnique
      .mockResolvedValueOnce({ id: 20, authorId: 99, parentId: null })
      .mockResolvedValueOnce({ id: 21, parentId: 20 });
    const facAccept = await runChain([acceptResearchDiscussionReply], {
      user: { id: 2, role: 'RESEARCH_ADMIN' },
      params: { id: '20', replyId: '21' },
    });
    expect(facAccept.res.code).toBe(200);

    mocks.prisma.researchDiscussion.findUnique.mockResolvedValue({ id: 20, authorId: 99 });
    mocks.prisma.researchDiscussion.update.mockResolvedValue({ id: 20, content: 'Edited' });
    const facEdit = await runChain([updateResearchDiscussion], {
      user: { id: 2, role: 'RESEARCH_ADMIN' },
      params: { id: '20' },
      body: { content: 'Edited' },
    });
    expect(facEdit.res.code).toBe(200);

    mocks.prisma.researchDiscussion.findUnique.mockResolvedValue({ id: 20, authorId: 99 });
    mocks.prisma.researchDiscussion.delete.mockResolvedValue({});
    const facDel = await runChain([deleteResearchDiscussion], {
      user: { id: 2, role: 'RESEARCH_ADMIN' },
      params: { id: '20' },
    });
    expect(facDel.res.code).toBe(200);

    mocks.prisma.researchDiscussion.findUnique.mockResolvedValue({ id: 30, authorId: 99 });
    const facCommentDel = await runChain([deleteExperienceComment], {
      user: { id: 2, role: 'RESEARCH_ADMIN' },
      params: { commentId: '30' },
    });
    expect(facCommentDel.res.code).toBe(200);
  });
});

describe('Career Vault draft visibility, resume routes & comment deletion (routes/forum.js & ForumController)', () => {
  const resumePutChain = getRouteStack(forumRouter, 'put', '/posts/:id/resume');

  it('blocks STUDENT and ANNOUNCEMENT_ADMIN from viewing DRAFT/ALL posts', async () => {
    for (const role of ['STUDENT', 'ANNOUNCEMENT_ADMIN']) {
      const { res } = await runChain([getAllPosts], {
        user: { id: 5, role },
        query: { status: 'DRAFT' },
      });
      expect(res.code).toBe(403);
    }

    mocks.prisma.experience.findMany.mockResolvedValue([]);
    mocks.prisma.experience.count.mockResolvedValue(0);
    const adminRes = await runChain([getAllPosts], {
      user: { id: 6, role: 'CAREER_ADMIN' },
      query: { status: 'ALL' },
    });
    expect(adminRes.res.code).toBe(200);
  });

  it('prevents non-Career-Admin from publishing posts directly on create or edit', async () => {
    const createPub = await runChain([addpost], {
      user: { id: 5, role: 'STUDENT' },
      body: { title: 'My Exp', description: 'Desc', status: 'PUBLISHED' },
    });
    expect(createPub.res.code).toBe(403);

    mocks.prisma.experience.findUnique.mockResolvedValue({
      id: 1,
      status: 'DRAFT',
      uploadedById: 5,
      uploadedBy: { id: 5, displayName: 'Stu' },
    });
    const editPub = await runChain([editPost], {
      user: { id: 5, role: 'STUDENT' },
      params: { id: '1' },
      body: { title: 'My Exp', description: 'Desc', status: 'PUBLISHED' },
    });
    expect(editPub.res.code).toBe(403);
  });

  it('returns 403 JSON (not 500) on resume endpoints for unauthorized roles', async () => {
    mocks.jwtVerify.mockReturnValue({ email: 'ann@iitp.ac.in' });
    mocks.prisma.user.findFirst.mockResolvedValue({ id: 8, role: 'ANNOUNCEMENT_ADMIN' });
    mocks.prisma.user.update.mockResolvedValue({});
    const { res, err } = await runChain(resumePutChain, {
      cookies: { token: 'ok' },
      params: { id: '1' },
      body: { resumeUrl: 'resumes/test.pdf' },
    });
    expect(err).toBeNull();
    expect(res.code).toBe(403);

    mocks.prisma.experience.findUnique.mockResolvedValue({ id: 1, resumeUrl: null });
    mocks.prisma.experience.update.mockResolvedValue({ id: 1, resumeUrl: 'resumes/test.pdf' });
    const adminOk = await runChain([addOrUpdateResume], {
      user: { id: 6, role: 'CAREER_ADMIN' },
      params: { id: '1' },
      body: { resumeUrl: 'resumes/test.pdf' },
    });
    expect(adminOk.res.code).toBe(200);
  });

  it('allows CAREER_ADMIN to delete any comment while blocking non-owner STUDENT', async () => {
    mocks.prisma.comment.findUnique.mockResolvedValue({ id: 42, userId: 99 });
    const stuDel = await runChain([deleteComment], {
      user: { id: 5, role: 'STUDENT' },
      params: { id: '42' },
    });
    expect(stuDel.res.code).toBe(403);

    mocks.prisma.comment.delete.mockResolvedValue({});
    const adminDel = await runChain([deleteComment], {
      user: { id: 6, role: 'CAREER_ADMIN' },
      params: { id: '42' },
    });
    expect(adminDel.res.code).toBe(200);
  });
});

describe('Mass assignment prevention in admin controllers', () => {
  it('strips unexpected fields like uploadedById and id in editAnnouncement and createOpportunity', async () => {
    mocks.prisma.announcement.findUnique.mockResolvedValue({ id: 1 });
    mocks.prisma.announcement.update.mockResolvedValue({ id: 1 });
    await runChain([editAnnouncement], {
      params: { id: '1' },
      body: { title: 'Updated', uploadedById: 999, id: 999 },
    });
    expect(mocks.prisma.announcement.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { title: 'Updated' },
    });

    mocks.prisma.financeVault.create.mockResolvedValue({ id: 2 });
    await runChain([createOpportunity], {
      user: { id: 1, role: 'FINANCE_ADMIN' },
      body: { title: 'Grant', description: 'Desc', category: 'GRANT', id: 999, unexpectedField: 'hack' },
    });
    expect(mocks.prisma.financeVault.create).toHaveBeenCalledWith({
      data: { title: 'Grant', description: 'Desc', category: 'GRANT' },
    });
  });
});

describe('Frontend role mapping alignment (client-acc/src/config/roles.js)', () => {
  it('excludes ANNOUNCEMENT_ADMIN from Career Vault posts and routes every admin role cleanly', () => {
    expect(FE_CAREER_ROLES).toEqual(['SUPER_ADMIN', 'CAREER_ADMIN']);
    expect(getRoleDefaultPath('SUPER_ADMIN')).toBe('/admin/dashboard');
    expect(getRoleDefaultPath('ANNOUNCEMENT_ADMIN')).toBe('/admin/dashboard');
    expect(getRoleDefaultPath('RESOURCE_ADMIN')).toBe('/admin/dashboard');
    expect(getRoleDefaultPath('CAREER_ADMIN')).toBe('/admin/manage-posts');
    expect(getRoleDefaultPath('FINANCE_ADMIN')).toBe('/admin/finance-vault');
    expect(getRoleDefaultPath('RESEARCH_ADMIN')).toBe('/admin/research-vault');
    expect(getRoleDefaultPath('STUDENT')).toBe('/dashboard/courses');

    expect(canAccessAdminPath('FACULTY', '/admin/finance-vault')).toBe(false);
    expect(canAccessAdminPath('ANNOUNCEMENT_ADMIN', '/admin/manage-posts')).toBe(false);
    expect(canAccessAdminPath('RESEARCH_ADMIN', '/admin/level-up')).toBe(false);
    expect(canAccessAdminPath('FINANCE_ADMIN', '/admin/level-up')).toBe(false);
    expect(canAccessAdminPath('ANNOUNCEMENT_ADMIN', '/admin/level-up')).toBe(false);
    expect(canAccessAdminPath('RESOURCE_ADMIN', '/admin/level-up')).toBe(true);
    expect(canAccessAdminPath('FACULTY', '/admin/level-up')).toBe(false);
    // FACULTY: only overview, courses and course files.
    for (const path of ['/admin/dashboard', '/admin/manage-courses', '/admin/manage-resources']) {
      expect(canAccessAdminPath('FACULTY', path)).toBe(true);
    }
    for (const path of ['/admin/manage-users', '/admin/manage-announcements', '/admin/manage-posts', '/admin/careers/review', '/admin/research-vault', '/admin/manage-doubts']) {
      expect(canAccessAdminPath('FACULTY', path)).toBe(false);
    }
    // Faculty waiting for approval can't open any admin page and land on the waiting page.
    expect(canAccessAdminPath('PENDING_FACULTY', '/admin/dashboard')).toBe(false);
    expect(canAccessAdminPath('PENDING_FACULTY', '/admin')).toBe(false);
    expect(getRoleDefaultPath('PENDING_FACULTY')).toBe('/pending-approval');
    expect(canAccessAdminPath('SUPER_ADMIN', '/admin/level-up')).toBe(true);
    // Documents admins land on and can only open the Important Documents admin page.
    expect(getRoleDefaultPath('DOCUMENTS_ADMIN')).toBe('/admin/documents');
    expect(canAccessAdminPath('DOCUMENTS_ADMIN', '/admin/documents')).toBe(true);
    expect(canAccessAdminPath('SUPER_ADMIN', '/admin/documents')).toBe(true);
    for (const path of ['/admin/dashboard', '/admin/manage-users', '/admin/manage-announcements', '/admin/manage-courses']) {
      expect(canAccessAdminPath('DOCUMENTS_ADMIN', path)).toBe(false);
    }
    for (const role of ['FACULTY', 'ANNOUNCEMENT_ADMIN', 'STUDENT']) {
      expect(canAccessAdminPath(role, '/admin/documents')).toBe(false);
    }
  });
});
