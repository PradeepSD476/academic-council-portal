import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  prisma: {
    user: { findFirst: vi.fn(), update: vi.fn() },
    verification: { findFirst: vi.fn(), deleteMany: vi.fn(), delete: vi.fn() },
    $transaction: vi.fn(),
  },
  compare: vi.fn(),
}));

vi.mock('../../config/db.js', () => ({ default: mocks.prisma }));
vi.mock('../../utils/mail/sendOTP.js', () => ({ default: vi.fn() }));
vi.mock('../../services/profile/photos.js', () => ({ resolvePhotoURL: vi.fn(async (p) => p) }));
vi.mock('bcryptjs', () => ({ default: { hash: vi.fn(async () => 'hashed'), compare: mocks.compare } }));

import jwt from 'jsonwebtoken';
import { createMemoryStore, createRedisStore, setKvForTests } from '../../config/redis.js';
import { rateLimit, emailKey, isPrivateIp, OTP_MAX_FAILURES } from '../../middlewares/authRateLimit.js';
import { verifyResetOtp, Register } from '../../controllers/authControllers.js';
import { checkAuth } from '../../middlewares/checkAuth.js';
import { findUserByEmail, touchLastSeen } from '../../services/auth/currentUser.js';

const response = () => {
  const res = { code: 200, body: null, headers: {} };
  res.status = (c) => { res.code = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.set = (k, v) => { res.headers[k] = v; return res; };
  return res;
};
const run = async (mw, req) => {
  const res = response();
  let passed = false;
  await mw(req, res, () => { passed = true; });
  return { res, passed };
};

let store;
beforeEach(() => {
  vi.clearAllMocks();
  store = createMemoryStore();
  setKvForTests(store);
  process.env.SECRET_KEY = 'test-secret';
});
afterEach(() => { vi.useRealTimers(); });

describe('memory kv store', () => {
  it('counts within a window and starts over after it expires', async () => {
    vi.useFakeTimers();
    expect(await store.incr('k', 60)).toBe(1);
    expect(await store.incr('k', 60)).toBe(2);
    expect(await store.ttl('k')).toBe(60);
    vi.advanceTimersByTime(61_000);
    expect(await store.incr('k', 60)).toBe(1);
  });

  it('setNx only succeeds once per TTL', async () => {
    vi.useFakeTimers();
    expect(await store.setNx('s', 10)).toBe(true);
    expect(await store.setNx('s', 10)).toBe(false);
    vi.advanceTimersByTime(11_000);
    expect(await store.setNx('s', 10)).toBe(true);
  });

  it('evicts the oldest keys when full', async () => {
    const small = createMemoryStore({ maxKeys: 2 });
    await small.set('a', 1, 60); await small.set('b', 2, 60); await small.set('c', 3, 60);
    expect(await small.get('a')).toBeNull();
    expect(await small.get('c')).toBe(3);
  });
});

describe('redis kv store', () => {
  it('falls back to memory when Redis calls fail, and warns once a minute', async () => {
    const broken = new Proxy({}, { get: () => () => { throw new Error('ECONNREFUSED'); } });
    const log = { warn: vi.fn() };
    const redis = createRedisStore(broken, createMemoryStore(), { log });
    expect(await redis.incr('x', 60)).toBe(1);
    expect(await redis.incr('x', 60)).toBe(2);
    expect(await redis.setNx('y', 60)).toBe(true);
    expect(log.warn).toHaveBeenCalledTimes(1);
  });

  it('uses INCR + EXPIRE NX when Redis works', async () => {
    const chain = { incr: vi.fn(() => chain), expire: vi.fn(() => chain), exec: vi.fn(async () => [[null, 3], [null, 0]]) };
    const client = { multi: () => chain };
    const redis = createRedisStore(client);
    expect(await redis.incr('x', 60)).toBe(3);
    expect(chain.expire).toHaveBeenCalledWith('x', 60, 'NX');
  });
});

describe('auth rate limit', () => {
  const limiter = rateLimit('t', [{ by: 'ip', max: 3, windowSec: 60 }, { by: 'email', max: 2, windowSec: 60 }]);

  it('allows up to the limit, then answers 429 with Retry-After', async () => {
    const req = { ip: '1.1.1.1', body: { email: 'A@iitp.ac.in' } };
    expect((await run(limiter, req)).passed).toBe(true);
    expect((await run(limiter, req)).passed).toBe(true);
    const { res, passed } = await run(limiter, req);
    expect(passed).toBe(false);
    expect(res.code).toBe(429);
    expect(res.body.error).toBe('RATE_LIMITED');
    expect(Number(res.headers['Retry-After'])).toBeGreaterThan(0);
  });

  it('counts IP and email separately, and treats email case-insensitively', async () => {
    // Different emails from one IP: the IP rule trips at the 4th request.
    for (const email of ['a@x.in', 'b@x.in', 'c@x.in']) {
      expect((await run(limiter, { ip: '2.2.2.2', body: { email } })).passed).toBe(true);
    }
    expect((await run(limiter, { ip: '2.2.2.2', body: { email: 'd@x.in' } })).res.code).toBe(429);
    // One email from different IPs: the email rule trips at the 3rd.
    expect((await run(limiter, { ip: '3.3.3.1', body: { email: 'Z@x.in' } })).passed).toBe(true);
    expect((await run(limiter, { ip: '3.3.3.2', body: { email: ' z@X.in ' } })).passed).toBe(true);
    expect((await run(limiter, { ip: '3.3.3.3', body: { email: 'z@x.in' } })).res.code).toBe(429);
  });

  it('opens again once the window passes', async () => {
    vi.useFakeTimers();
    const req = { ip: '4.4.4.4', body: {} };
    for (let i = 0; i < 3; i++) await run(limiter, req);
    expect((await run(limiter, req)).res.code).toBe(429);
    vi.advanceTimersByTime(61_000);
    expect((await run(limiter, req)).passed).toBe(true);
  });

  it('skips the IP rule for campus/private addresses but still limits by email', async () => {
    // Many different students behind the campus NAT gateway: no shared IP cap.
    for (let i = 0; i < 10; i++) {
      expect((await run(limiter, { ip: '192.168.251.1', body: { email: `s${i}@x.in` } })).passed).toBe(true);
    }
    // One account is still capped.
    await run(limiter, { ip: '192.168.251.1', body: { email: 'same@x.in' } });
    await run(limiter, { ip: '192.168.251.1', body: { email: 'same@x.in' } });
    expect((await run(limiter, { ip: '192.168.251.1', body: { email: 'same@x.in' } })).res.code).toBe(429);
  });

  it.each([
    ['192.168.251.1', true], ['10.0.0.5', true], ['172.16.1.253', true], ['172.31.9.9', true], ['::ffff:192.168.1.2', true],
    ['127.0.0.1', true], ['::1', true], ['172.15.0.1', false], ['172.32.0.1', false], ['49.43.94.4', false], ['1.187.170.18', false],
  ])('isPrivateIp(%s) is %s', (ip, expected) => {
    expect(isPrivateIp(ip)).toBe(expected);
  });

  it('never puts a raw email in a key', async () => {
    await run(limiter, { ip: '5.5.5.5', body: { email: 'secret@iitp.ac.in' } });
    expect(await store.get(`rl:t:email:${emailKey('secret@iitp.ac.in')}`)).toBe(1);
    expect(emailKey('secret@iitp.ac.in')).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe('password-reset OTP attempt cap', () => {
  const verify = (otp) => run(verifyResetOtp, { body: { email: 'u@iitp.ac.in', otp } });

  beforeEach(() => {
    mocks.prisma.verification.findFirst.mockResolvedValue({ id: 77, otpHash: 'hashed' });
    mocks.prisma.verification.deleteMany.mockResolvedValue({ count: 1 });
  });

  it(`discards the OTP on the ${OTP_MAX_FAILURES}th wrong guess`, async () => {
    mocks.compare.mockResolvedValue(false);
    for (let i = 1; i < OTP_MAX_FAILURES; i++) {
      expect((await verify('222222')).res.body.error).toBe('OTP_INCORRECT');
    }
    expect(mocks.prisma.verification.deleteMany).not.toHaveBeenCalled();
    const { res } = await verify('222222');
    expect(res.body.error).toBe('OTP_TOO_MANY_ATTEMPTS');
    expect(mocks.prisma.verification.deleteMany).toHaveBeenCalledWith({ where: { id: 77 } });
  });

  it('still accepts the right OTP after a few wrong ones', async () => {
    mocks.compare.mockResolvedValue(false);
    await verify('222222'); await verify('333333');
    mocks.compare.mockResolvedValue(true);
    const { res } = await verify('234567');
    expect(res.code).toBe(200);
    expect(res.body.resetToken).toBeTruthy();
  });
});

describe('sign-up OTP attempt cap', () => {
  it(`discards the sign-up OTP on the ${OTP_MAX_FAILURES}th wrong guess`, async () => {
    const tx = { verification: { findFirst: vi.fn(async () => ({ id: 88, otpHash: 'hashed' })), deleteMany: vi.fn() }, user: { create: vi.fn() } };
    mocks.prisma.$transaction.mockImplementation(async (fn) => fn(tx));
    mocks.compare.mockResolvedValue(false);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const body = { displayName: 'S', email: 'stu_2401ai01@iitp.ac.in', password: 'secret123', confirmPassword: 'secret123', otp: '222222' };
    for (let i = 1; i < OTP_MAX_FAILURES; i++) {
      expect((await run(Register, { body })).res.body.error).toBe('OTP_INCORRECT');
    }
    const { res } = await run(Register, { body });
    expect(res.body.error).toBe('OTP_TOO_MANY_ATTEMPTS');
    expect(mocks.prisma.verification.deleteMany).toHaveBeenCalledWith({ where: { id: 88 } });
    expect(tx.user.create).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('signed-in user lookup', () => {
  const user = { id: 9, email: 'stu_2401ai01@iitp.ac.in', role: 'STUDENT' };
  const token = () => jwt.sign({ email: user.email }, 'test-secret');

  it('uses the exact (indexed) email match and skips the case-insensitive scan', async () => {
    mocks.prisma.user.findFirst.mockResolvedValueOnce(user);
    expect(await findUserByEmail(' STU_2401AI01@iitp.ac.in ')).toBe(user);
    expect(mocks.prisma.user.findFirst).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.user.findFirst).toHaveBeenCalledWith({ where: { email: 'stu_2401ai01@iitp.ac.in' } });
  });

  it('falls back to the case-insensitive match for legacy mixed-case rows', async () => {
    mocks.prisma.user.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce(user);
    expect(await findUserByEmail(user.email)).toBe(user);
    expect(mocks.prisma.user.findFirst).toHaveBeenLastCalledWith({ where: { email: { equals: user.email, mode: 'insensitive' } } });
  });

  it('reads the user fresh each request, so a role change applies at once', async () => {
    mocks.prisma.user.findFirst.mockResolvedValueOnce(user).mockResolvedValueOnce({ ...user, role: 'SUPER_ADMIN' });
    const first = { cookies: { token: token() } };
    await run(checkAuth, first);
    const second = { cookies: { token: token() } };
    await run(checkAuth, second);
    expect(first.user.role).toBe('STUDENT');
    expect(second.user.role).toBe('SUPER_ADMIN');
  });

  it('answers 404 when the account no longer exists', async () => {
    mocks.prisma.user.findFirst.mockResolvedValue(null);
    const { res, passed } = await run(checkAuth, { cookies: { token: token() } });
    expect(passed).toBe(false);
    expect(res.code).toBe(404);
  });

  it('writes lastseen at most once per 5 minutes per user', async () => {
    vi.useFakeTimers();
    mocks.prisma.user.findFirst.mockResolvedValue(user);
    for (let i = 0; i < 5; i++) await run(checkAuth, { cookies: { token: token() } });
    await vi.runAllTicks();
    expect(mocks.prisma.user.update).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5 * 60 * 1000 + 1000);
    expect(await touchLastSeen(user.id)).toBe(true);
    expect(mocks.prisma.user.update).toHaveBeenCalledTimes(2);
  });

  it('never fails the request when the lastseen write fails', async () => {
    mocks.prisma.user.findFirst.mockResolvedValue(user);
    mocks.prisma.user.update.mockRejectedValue(new Error('db down'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { passed } = await run(checkAuth, { cookies: { token: token() } });
    expect(passed).toBe(true);
    spy.mockRestore();
  });
});
