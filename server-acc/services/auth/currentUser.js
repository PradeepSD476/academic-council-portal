// Turns the session cookie into the signed-in user. Used by checkAuth, optionalAuth and /auth/me.
import jwt from 'jsonwebtoken';
import prisma from '../../config/db.js';
import { kv } from '../../config/redis.js';

// Emails are stored lowercase (sign-up and login normalise them), so the exact match uses the
// unique index. Older rows with mixed case fall back to the case-insensitive scan.
export async function findUserByEmail(email) {
  const normalized = String(email).trim().toLowerCase();
  const exact = await prisma.user.findFirst({ where: { email: normalized } });
  if (exact) return exact;
  return prisma.user.findFirst({ where: { email: { equals: normalized, mode: 'insensitive' } } });
}

// Throws jsonwebtoken's errors for a bad or expired token. Returns { email, user } where user is
// null when the token has no email or the account no longer exists.
export async function userFromToken(token) {
  const decoded = jwt.verify(token, process.env.SECRET_KEY);
  const email = decoded?.email;
  if (!email) return { email: null, user: null };
  return { email, user: await findUserByEmail(email) };
}

export const LASTSEEN_EVERY_SEC = 5 * 60;

// Records activity at most once per user every 5 minutes, instead of a write on every request.
// Not awaited by callers' responses: a failed write is logged and never fails the request.
export async function touchLastSeen(userId) {
  try {
    if (!(await kv().setNx(`seen:${userId}`, LASTSEEN_EVERY_SEC))) return false;
    await prisma.user.update({ where: { id: userId }, data: { lastseen: new Date() } });
    return true;
  } catch (err) {
    console.error('[auth] lastseen update failed', err.message);
    return false;
  }
}
