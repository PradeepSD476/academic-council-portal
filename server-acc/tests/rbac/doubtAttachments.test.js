import { describe, it, expect } from 'vitest';
import { sanitizeUploadParams } from '../../middlewares/checkUploadAuth.js';

const upload = (filename, contentType) => sanitizeUploadParams({ filename, contentType, folder: 'doubts' });

describe('Doubt Forum attachments (doubts upload folder)', () => {
  it.each([
    ['notes.pdf', 'application/pdf'],
    ['sheet.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['slides.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    ['marks.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['old.doc', 'application/octet-stream'],
    ['data.csv', 'text/csv'],
    ['readme.txt', 'text/plain'],
    ['Screenshot.png', 'image/png'],
  ])('accepts %s', (filename, contentType) => {
    expect(upload(filename, contentType).error).toBeUndefined();
  });

  it.each([
    ['page.html', 'text/html'],
    ['page.html', 'application/pdf'],
    ['icon.svg', 'image/svg+xml'],
    ['bundle.zip', 'application/zip'],
    ['run.exe', 'application/octet-stream'],
    ['script.js', 'text/javascript'],
    ['notes.pdf', 'text/html'],
  ])('rejects %s sent as %s', (filename, contentType) => {
    expect(upload(filename, contentType).error).toBeTruthy();
  });
});
