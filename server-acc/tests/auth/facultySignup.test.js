import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => {
  const tx = {
    verification: { findFirst: vi.fn(), deleteMany: vi.fn() },
    user: { create: vi.fn() },
  };
  return {
    tx,
    prisma: {
      $transaction: vi.fn(async (fn) => fn(tx)),
      verification: { findFirst: vi.fn(), create: vi.fn() },
    },
    sendOTP: vi.fn(),
  };
});

vi.mock('../../config/db.js', () => ({ default: mocks.prisma }));
vi.mock('../../utils/mail/sendOTP.js', () => ({ default: mocks.sendOTP }));
vi.mock('../../services/profile/photos.js', () => ({ resolvePhotoURL: vi.fn(async (p) => p) }));
vi.mock('bcryptjs', () => ({ default: { hash: vi.fn(async () => 'hashed'), compare: vi.fn(async () => true) } }));

import { checkFacultyEmail } from '../../utils/checkValidEmail.js';
import { Register, sendEmailVerification } from '../../controllers/authControllers.js';

const response = () => {
  const res = { code: 200, body: null };
  res.status = (c) => { res.code = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
};
const call = async (handler, body) => { const res = response(); await handler({ body }, res); return res; };

const signup = (email, accountType) => ({
  displayName: 'Dr Test', email, password: 'secret123', confirmPassword: 'secret123', otp: '234567', accountType,
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.tx.verification.findFirst.mockResolvedValue({ id: 1, otpHash: 'hashed' });
  mocks.tx.verification.deleteMany.mockResolvedValue({ count: 1 });
  mocks.tx.user.create.mockResolvedValue({ id: 5 });
  mocks.prisma.verification.findFirst.mockResolvedValue(null);
});

describe('checkFacultyEmail', () => {
  it.each(['name@iitp.ac.in', 'first_last@iitp.ac.in', 'a.b@iitp.ac.in', '  Prof.X@IITP.AC.IN '])('accepts %s', (email) => {
    expect(checkFacultyEmail(email)).toMatchObject({ valid: true, email: email.trim().toLowerCase() });
  });

  it.each([
    ['name_2401ai36@iitp.ac.in', 'STUDENT_EMAIL'],
    ['name_2321cs05@iitp.ac.in', 'STUDENT_EMAIL'],
    ['prof@gmail.com', 'NOT_IITP_EMAIL'],
    ['.dot@iitp.ac.in', 'INVALID_EMAIL_FORMAT'],
    ['bad name@iitp.ac.in', 'INVALID_EMAIL_FORMAT'],
    ['', 'MISSING_EMAIL'],
  ])('rejects %s', (email, code) => {
    expect(() => checkFacultyEmail(email)).toThrow(expect.objectContaining({ code }));
  });
});

describe('faculty sign-up', () => {
  it('creates a PENDING_FACULTY account with no roll details', async () => {
    const res = await call(Register, signup('prof@iitp.ac.in', 'faculty'));
    expect(res.code).toBe(201);
    expect(res.body.data).toEqual({ pendingApproval: true });
    const { data } = mocks.tx.user.create.mock.calls[0][0];
    expect(data).toMatchObject({ email: 'prof@iitp.ac.in', role: 'PENDING_FACULTY' });
    expect(data.rollNo).toBeUndefined();
    expect(data.branchName).toBeUndefined();
  });

  it('rejects a student roll address on the faculty form and a faculty address on the student form', async () => {
    expect((await call(Register, signup('name_2401ai36@iitp.ac.in', 'faculty'))).code).toBe(400);
    expect((await call(Register, signup('prof@iitp.ac.in'))).code).toBe(400);
    expect(mocks.tx.user.create).not.toHaveBeenCalled();
  });

  it('still registers students as STUDENT with roll details', async () => {
    const res = await call(Register, signup('name_2401ai36@iitp.ac.in'));
    expect(res.code).toBe(201);
    const { data } = mocks.tx.user.create.mock.calls[0][0];
    expect(data.role).toBeUndefined();
    expect(data).toMatchObject({ rollNo: '2401AI36', branchName: 'AI' });
  });

  it('sends an OTP to a faculty address only when accountType is faculty', async () => {
    expect((await call(sendEmailVerification, { type: 'EMAIL_VERIFICATION', email: 'prof@iitp.ac.in', accountType: 'faculty' })).code).toBe(200);
    expect(mocks.sendOTP).toHaveBeenCalledWith(expect.objectContaining({ to: 'prof@iitp.ac.in' }));
    expect((await call(sendEmailVerification, { type: 'EMAIL_VERIFICATION', email: 'prof@iitp.ac.in' })).code).toBe(400);
  });
});
