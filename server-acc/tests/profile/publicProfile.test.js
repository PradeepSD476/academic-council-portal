import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => {
  const model = () => ({ findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn() });
  return { user: model(), experience: model(), doubt: model(), researchDiscussion: model(), researchResource: model() };
});
vi.mock('../../config/db.js', () => ({ default: mocks }));
vi.mock('../../utils/signedUrl.js', () => ({ getPublicUrl: async ({ filePath }) => `https://storage/${filePath}?signed=yes` }));

import { ACTIVITY_LIMIT, getPublicProfile } from '../../controllers/publicProfileController.js';

const photo = 'profile-photos/7/1795300000000-12345678-1234-1234-1234-123456789abc.png';
const person = {
  id: 7, displayName: 'Abhrajit Chowdhury', photoURL: photo, email: 'abhrajit_2401cs07@iitp.ac.in', rollNo: '2401CS07',
  branchName: 'CS', admissionYear: 2024, program: 'BTECH', role: 'STUDENT', createdAt: new Date('2025-03-01'),
};
const response = () => ({ code: null, body: null, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
async function call(id) {
  const res = response();
  await getPublicProfile({ user: { id: 1, role: 'STUDENT' }, params: { id }, query: {}, body: {} }, res);
  return res;
}

beforeEach(() => {
  vi.resetAllMocks();
  process.env.MINIO_BUCKET_NAME = 'bucket';
  mocks.user.findUnique.mockResolvedValue(person);
  for (const m of ['experience', 'doubt', 'researchDiscussion', 'researchResource']) {
    mocks[m].findMany.mockResolvedValue([]);
    mocks[m].count.mockResolvedValue(0);
  }
});

describe('public profiles', () => {
  it.each(['abc', '0', '-3', '1.5'])('rejects the invalid id %s', async (id) => {
    expect((await call(id)).code).toBe(400);
    expect(mocks.user.findUnique).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing user', async () => {
    mocks.user.findUnique.mockResolvedValue(null);
    expect((await call('99')).code).toBe(404);
  });

  it('selects only the public fields and signs the photo', async () => {
    const res = await call('7');
    expect(res.code).toBe(200);
    const select = mocks.user.findUnique.mock.calls[0][0].select;
    expect(Object.keys(select).sort()).toEqual(
      ['admissionYear', 'branchName', 'createdAt', 'displayName', 'email', 'id', 'photoURL', 'program', 'role', 'rollNo'],
    );
    for (const field of ['password', 'cpi', 'programme', 'lastseen']) expect(select).not.toHaveProperty(field);
    expect(res.body.data.user.email).toBe(person.email);
    expect(res.body.data.user.rollNo).toBe('2401CS07');
    expect(res.body.data.user.photoURL).toContain('?signed=yes');
  });

  it('lists only public contributions, newest first, capped, with totals', async () => {
    mocks.experience.findMany.mockResolvedValue([{ id: 3, title: 'Google SWE intern' }]);
    mocks.experience.count.mockResolvedValue(14);
    mocks.doubt.count.mockResolvedValue(2);
    mocks.researchDiscussion.findMany.mockResolvedValue([{ id: 5, title: null, content: '  How do I   find a guide?  ', createdAt: new Date() }]);
    mocks.researchDiscussion.count.mockResolvedValue(1);
    const res = await call('7');

    const where = (m) => mocks[m].findMany.mock.calls[0][0].where;
    expect(where('experience')).toEqual({ uploadedById: 7, status: 'PUBLISHED' });
    expect(where('doubt')).toEqual({ authorId: 7, isHidden: false });
    expect(where('researchDiscussion')).toEqual({ authorId: 7, parentId: null, resourceId: null });
    expect(where('researchResource')).toEqual({ uploadedById: 7, type: 'EXPERIENCE', status: 'APPROVED' });
    for (const m of ['experience', 'doubt', 'researchDiscussion', 'researchResource']) {
      expect(mocks[m].findMany.mock.calls[0][0]).toMatchObject({ orderBy: { createdAt: 'desc' }, take: ACTIVITY_LIMIT });
      expect(mocks[m].count.mock.calls[0][0].where).toEqual(where(m));
    }

    const { activity } = res.body.data;
    expect(activity.experiences).toEqual({ total: 14, items: [{ id: 3, title: 'Google SWE intern' }] });
    expect(activity.doubts.total).toBe(2);
    expect(activity.researchQuestions.items[0]).toMatchObject({ id: 5, title: 'How do I find a guide?' });
    expect(activity.researchQuestions.items[0]).not.toHaveProperty('content');
  });

  it('returns 500 without details when the database fails', async () => {
    mocks.user.findUnique.mockRejectedValue(new Error('db down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call('7');
    expect(res.code).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('db down');
  });
});
