import prisma from '../config/db.js';
import { storage } from '../config/minio.js';
import { getPublicUrl } from '../utils/signedUrl.js';

// Important Documents: curricula, academic calendars, holiday lists, timetables and application formats.
// Every logged-in user can see every document. Programme / branch / batch tags are only filters, and an
// untagged document matches every filter.

export const DOCUMENT_CATEGORIES = ['CURRICULUM', 'ACADEMIC_CALENDAR', 'HOLIDAYS', 'TIMETABLE', 'FORMATS', 'OTHER'];
export const DOCUMENT_PROGRAMS = ['BTECH', 'MTECH', 'MSC', 'PHD'];

const MAX_LIMIT = 50;
const MAX_TITLE = 200;
const MAX_DESCRIPTION = 2000;
const MAX_BRANCHES = 20;
const BRANCH_REGEX = /^[A-Z]{2}$/;
const FILE_PREFIX = 'documents/';

const badRequest = (res, message) => res.status(400).json({ success: false, error: 'BadRequest', message });

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const blank = (value) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const removeStoredFile = async (filePath) => {
  if (!filePath) return;
  try {
    await storage.removeObject(process.env.MINIO_BUCKET_NAME, filePath);
  } catch (err) {
    console.error('Failed to delete document file from storage:', err);
  }
};

// Checks the fields that were sent and returns { data } with cleaned values, or { error }.
// On create every required field must be present; on update only the sent keys are checked.
export function cleanDocumentInput(body, { partial = false } = {}) {
  const input = body && typeof body === 'object' ? body : {};
  const data = {};

  if (!partial || has(input, 'title')) {
    if (typeof input.title !== 'string' || !input.title.trim()) return { error: 'Title is required.' };
    if (input.title.trim().length > MAX_TITLE) return { error: `Title must be at most ${MAX_TITLE} characters.` };
    data.title = input.title.trim();
  }

  if (has(input, 'description')) {
    if (blank(input.description)) data.description = null;
    else if (typeof input.description !== 'string') return { error: 'Description must be text.' };
    else if (input.description.trim().length > MAX_DESCRIPTION) return { error: `Description must be at most ${MAX_DESCRIPTION} characters.` };
    else data.description = input.description.trim();
  }

  if (!partial || has(input, 'category')) {
    if (!DOCUMENT_CATEGORIES.includes(input.category)) return { error: 'Choose a valid category.' };
    data.category = input.category;
  }

  if (has(input, 'filePath')) {
    if (blank(input.filePath)) data.filePath = null;
    else if (typeof input.filePath !== 'string' || !input.filePath.startsWith(FILE_PREFIX) || input.filePath.includes('..')) {
      return { error: 'Invalid file.' };
    } else data.filePath = input.filePath;
  }

  if (has(input, 'externalUrl')) {
    if (blank(input.externalUrl)) data.externalUrl = null;
    else if (typeof input.externalUrl !== 'string' || !isHttpUrl(input.externalUrl.trim())) {
      return { error: 'The link must start with http:// or https://.' };
    } else data.externalUrl = input.externalUrl.trim();
  }

  if (data.filePath && data.externalUrl) return { error: 'Add either a file or a link, not both.' };
  if (!partial && !data.filePath && !data.externalUrl) return { error: 'Add a file or a link.' };

  if (has(input, 'program')) {
    if (blank(input.program)) data.program = null;
    else if (!DOCUMENT_PROGRAMS.includes(input.program)) return { error: 'Choose a valid programme.' };
    else data.program = input.program;
  }

  if (has(input, 'branches')) {
    if (input.branches === null) data.branches = [];
    else if (!Array.isArray(input.branches)) return { error: 'Branches must be a list.' };
    else {
      const branches = [...new Set(input.branches.map((b) => (typeof b === 'string' ? b.trim().toUpperCase() : '')))];
      if (branches.length > MAX_BRANCHES || branches.some((b) => !BRANCH_REGEX.test(b))) {
        return { error: 'Branches must be two-letter codes such as CS or EE.' };
      }
      data.branches = branches;
    }
  }

  if (has(input, 'admissionYear')) {
    if (blank(input.admissionYear)) data.admissionYear = null;
    else {
      const year = Number(input.admissionYear);
      if (!Number.isInteger(year) || year < 2000 || year > 2100) return { error: 'Batch must be a year such as 2024.' };
      data.admissionYear = year;
    }
  }

  if (has(input, 'isPinned')) data.isPinned = input.isPinned === true;

  return { data };
}

// Builds the Prisma filter from the query string. Each audience filter keeps untagged documents.
export function buildDocumentWhere(query = {}) {
  const and = [];

  if (DOCUMENT_CATEGORIES.includes(query.category)) and.push({ category: query.category });

  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';
  if (q) {
    and.push({
      OR: [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ],
    });
  }

  if (DOCUMENT_PROGRAMS.includes(query.program)) {
    and.push({ OR: [{ program: null }, { program: query.program }] });
  }

  const branch = typeof query.branch === 'string' ? query.branch.trim().toUpperCase() : '';
  if (BRANCH_REGEX.test(branch)) {
    and.push({ OR: [{ branches: { isEmpty: true } }, { branches: { has: branch } }] });
  }

  const batch = Number(query.batch);
  if (query.batch !== undefined && query.batch !== '' && Number.isInteger(batch)) {
    and.push({ OR: [{ admissionYear: null }, { admissionYear: batch }] });
  }

  return and.length ? { AND: and } : {};
}

export const listDocuments = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const where = buildDocumentWhere(req.query);

  try {
    const [rows, total] = await Promise.all([
      prisma.importantDocument.findMany({
        where,
        orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: { uploadedBy: { select: { displayName: true } } },
      }),
      prisma.importantDocument.count({ where }),
    ]);

    const data = await Promise.all(
      rows.map(async (row) => ({
        ...row,
        fileURL: row.filePath
          ? await getPublicUrl({ bucketName: process.env.MINIO_BUCKET_NAME, filePath: row.filePath })
          : null,
      })),
    );

    return res.status(200).json({ success: true, data, pagination: { page, limit, total } });
  } catch (error) {
    console.error('listDocuments failed:', error);
    return res.status(500).json({ success: false, error: 'ServerError', message: "Couldn't load documents. Please try again." });
  }
};

export const createDocument = async (req, res) => {
  const { data, error } = cleanDocumentInput(req.body);
  if (error) return badRequest(res, error);

  try {
    const document = await prisma.importantDocument.create({
      data: { ...data, uploadedById: req.user.id },
    });
    return res.status(201).json({ success: true, message: 'Document added.', data: document });
  } catch (err) {
    console.error('createDocument failed:', err);
    return res.status(500).json({ success: false, error: 'ServerError', message: "Couldn't add the document. Please try again." });
  }
};

export const updateDocument = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return badRequest(res, 'Invalid document id.');

  const { data, error } = cleanDocumentInput(req.body, { partial: true });
  if (error) return badRequest(res, error);
  if (Object.keys(data).length === 0) return badRequest(res, 'Nothing to update.');

  try {
    const existing = await prisma.importantDocument.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, error: 'NotFound', message: 'Document not found.' });

    // A document points at either a file or a link: setting one clears the other.
    if (data.filePath) data.externalUrl = null;
    if (data.externalUrl) data.filePath = null;
    const finalFile = has(data, 'filePath') ? data.filePath : existing.filePath;
    const finalLink = has(data, 'externalUrl') ? data.externalUrl : existing.externalUrl;
    if (!finalFile && !finalLink) return badRequest(res, 'Add a file or a link.');

    const document = await prisma.importantDocument.update({ where: { id }, data });

    if (existing.filePath && existing.filePath !== finalFile) await removeStoredFile(existing.filePath);

    return res.status(200).json({ success: true, message: 'Document updated.', data: document });
  } catch (err) {
    console.error('updateDocument failed:', err);
    return res.status(500).json({ success: false, error: 'ServerError', message: "Couldn't update the document. Please try again." });
  }
};

export const deleteDocument = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return badRequest(res, 'Invalid document id.');

  try {
    const existing = await prisma.importantDocument.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, error: 'NotFound', message: 'Document not found.' });

    await prisma.importantDocument.delete({ where: { id } });
    await removeStoredFile(existing.filePath);

    return res.status(200).json({ success: true, message: 'Document deleted.' });
  } catch (err) {
    console.error('deleteDocument failed:', err);
    return res.status(500).json({ success: false, error: 'ServerError', message: "Couldn't delete the document. Please try again." });
  }
};
