import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  doc: { findMany: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), findUnique: vi.fn() },
  removeObject: vi.fn(),
}));
vi.mock('../../config/db.js', () => ({ default: { importantDocument: mocks.doc } }));
vi.mock('../../config/minio.js', () => ({ storage: { removeObject: mocks.removeObject } }));
vi.mock('../../utils/signedUrl.js', () => ({ getPublicUrl: async ({ filePath }) => `https://storage/${filePath}?signed=yes` }));

import {
  buildDocumentWhere,
  cleanDocumentInput,
  createDocument,
  deleteDocument,
  listDocuments,
  updateDocument,
} from '../../controllers/documentsController.js';

const admin = { id: 3, role: 'DOCUMENTS_ADMIN' };
const response = () => ({ code: null, body: null, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
async function call(handler, options = {}) {
  const res = response();
  await handler({ user: admin, body: {}, params: {}, query: {}, ...options }, res);
  return res;
}
const valid = { title: 'B.Tech CSE curriculum', category: 'CURRICULUM', filePath: 'documents/1-cse.pdf' };

beforeEach(() => {
  vi.resetAllMocks();
  process.env.MINIO_BUCKET_NAME = 'bucket';
  mocks.doc.create.mockImplementation(async ({ data }) => ({ id: 1, ...data }));
  mocks.doc.update.mockImplementation(async ({ data }) => ({ id: 1, ...data }));
  mocks.removeObject.mockResolvedValue(undefined);
});

describe('listing documents', () => {
  it('shows everything when no filters are chosen', () => {
    expect(buildDocumentWhere({})).toEqual({});
  });

  it('keeps untagged documents when filtering by programme, branch and batch', () => {
    const where = buildDocumentWhere({ program: 'BTECH', branch: 'cs', batch: '2024' });
    expect(where.AND).toEqual([
      { OR: [{ program: null }, { program: 'BTECH' }] },
      { OR: [{ branches: { isEmpty: true } }, { branches: { has: 'CS' } }] },
      { OR: [{ admissionYear: null }, { admissionYear: 2024 }] },
    ]);
  });

  it('searches titles and descriptions in every category unless one is chosen', () => {
    const search = { OR: [{ title: { contains: 'holiday', mode: 'insensitive' } }, { description: { contains: 'holiday', mode: 'insensitive' } }] };
    expect(buildDocumentWhere({ q: '  holiday ' })).toEqual({ AND: [search] });
    expect(buildDocumentWhere({ q: 'holiday', category: 'HOLIDAYS' })).toEqual({ AND: [{ category: 'HOLIDAYS' }, search] });
  });

  it('ignores unknown filter values', () => {
    expect(buildDocumentWhere({ category: 'SECRET', program: 'MBA', branch: 'computer', batch: 'abc' })).toEqual({});
  });

  it('returns pinned-first rows with signed file links and a total', async () => {
    mocks.doc.findMany.mockResolvedValue([
      { id: 1, title: 'Calendar', filePath: 'documents/cal.pdf', externalUrl: null },
      { id: 2, title: 'Holidays', filePath: null, externalUrl: 'https://www.iitp.ac.in/holidays' },
    ]);
    mocks.doc.count.mockResolvedValue(2);
    const res = await call(listDocuments, { user: { id: 9, role: 'STUDENT' }, query: { page: '1', limit: '500' } });
    expect(res.code).toBe(200);
    expect(mocks.doc.findMany.mock.calls[0][0]).toMatchObject({ orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }], take: 50 });
    expect(res.body.data[0].fileURL).toBe('https://storage/documents/cal.pdf?signed=yes');
    expect(res.body.data[1].fileURL).toBeNull();
    expect(res.body.pagination).toEqual({ page: 1, limit: 50, total: 2 });
  });
});

describe('creating documents', () => {
  it('creates a document with cleaned tags', async () => {
    const res = await call(createDocument, {
      body: { ...valid, title: '  B.Tech CSE curriculum ', program: 'BTECH', branches: ['cs', 'AI', 'cs'], admissionYear: '2024', isPinned: true, uploadedById: 99 },
    });
    expect(res.code).toBe(201);
    expect(mocks.doc.create.mock.calls[0][0].data).toEqual({
      title: 'B.Tech CSE curriculum', category: 'CURRICULUM', filePath: 'documents/1-cse.pdf',
      program: 'BTECH', branches: ['CS', 'AI'], admissionYear: 2024, isPinned: true, uploadedById: 3,
    });
  });

  it('accepts a link instead of a file', async () => {
    const res = await call(createDocument, { body: { title: 'Holiday list', category: 'HOLIDAYS', externalUrl: 'https://www.iitp.ac.in/holidays.pdf' } });
    expect(res.code).toBe(201);
  });

  it.each([
    [{ ...valid, title: '' }],
    [{ ...valid, title: 'x'.repeat(201) }],
    [{ ...valid, category: 'SECRET' }],
    [{ title: 'No file', category: 'OTHER' }],
    [{ ...valid, externalUrl: 'https://example.org/a.pdf' }],
    [{ title: 'Bad link', category: 'OTHER', externalUrl: 'javascript:alert(1)' }],
    [{ ...valid, filePath: 'announcements/1-x.pdf' }],
    [{ ...valid, filePath: 'documents/../secrets' }],
    [{ ...valid, program: 'MBA' }],
    [{ ...valid, branches: ['Computer Science'] }],
    [{ ...valid, branches: 'CS' }],
    [{ ...valid, admissionYear: 1999 }],
  ])('rejects invalid input %j', async (body) => {
    expect((await call(createDocument, { body })).code).toBe(400);
    expect(mocks.doc.create).not.toHaveBeenCalled();
  });

  it('cleans empty optional tags to "everyone"', () => {
    const { data } = cleanDocumentInput({ ...valid, program: '', branches: null, admissionYear: '', description: '  ' });
    expect(data).toMatchObject({ program: null, branches: [], admissionYear: null, description: null });
  });
});

describe('updating and deleting documents', () => {
  it('changes only the fields that were sent', async () => {
    mocks.doc.findUnique.mockResolvedValue({ id: 1, ...valid, externalUrl: null });
    const res = await call(updateDocument, { params: { id: '1' }, body: { title: 'Renamed', uploadedById: 99 } });
    expect(res.code).toBe(200);
    expect(mocks.doc.update.mock.calls[0][0]).toEqual({ where: { id: 1 }, data: { title: 'Renamed' } });
    expect(mocks.removeObject).not.toHaveBeenCalled();
  });

  it('removes the old file after it is replaced by a link', async () => {
    mocks.doc.findUnique.mockResolvedValue({ id: 1, ...valid, externalUrl: null });
    const res = await call(updateDocument, { params: { id: '1' }, body: { externalUrl: 'https://www.iitp.ac.in/c.pdf' } });
    expect(res.code).toBe(200);
    expect(mocks.doc.update.mock.calls[0][0].data).toEqual({ externalUrl: 'https://www.iitp.ac.in/c.pdf', filePath: null });
    expect(mocks.removeObject).toHaveBeenCalledWith('bucket', 'documents/1-cse.pdf');
  });

  it('refuses to leave a document with neither a file nor a link', async () => {
    mocks.doc.findUnique.mockResolvedValue({ id: 1, ...valid, externalUrl: null });
    const res = await call(updateDocument, { params: { id: '1' }, body: { filePath: '' } });
    expect(res.code).toBe(400);
    expect(mocks.doc.update).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing document', async () => {
    mocks.doc.findUnique.mockResolvedValue(null);
    expect((await call(updateDocument, { params: { id: '7' }, body: { title: 'X' } })).code).toBe(404);
    expect((await call(deleteDocument, { params: { id: '7' } })).code).toBe(404);
  });

  it('deletes the row and then its stored file', async () => {
    mocks.doc.findUnique.mockResolvedValue({ id: 1, ...valid });
    mocks.doc.delete.mockResolvedValue({});
    const res = await call(deleteDocument, { params: { id: '1' } });
    expect(res.code).toBe(200);
    expect(mocks.removeObject).toHaveBeenCalledWith('bucket', 'documents/1-cse.pdf');
    expect(mocks.doc.delete.mock.invocationCallOrder[0]).toBeLessThan(mocks.removeObject.mock.invocationCallOrder[0]);
  });

  it('still counts the delete when removing the file fails', async () => {
    mocks.doc.findUnique.mockResolvedValue({ id: 1, ...valid });
    mocks.doc.delete.mockResolvedValue({});
    mocks.removeObject.mockRejectedValue(new Error('storage down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await call(deleteDocument, { params: { id: '1' } })).code).toBe(200);
  });
});
