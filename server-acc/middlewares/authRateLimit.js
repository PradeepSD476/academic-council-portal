// Fixed-window rate limits for the sign-in, sign-up and password-reset endpoints, counted in the
// shared kv store (Redis, or memory as a fallback). Each limit counts by client IP and, where the
// request names an account, by email too. Emails are hashed before they become keys.
import crypto from 'crypto';
import { kv } from '../config/redis.js';

export const emailKey = (email) =>
  crypto.createHash('sha256').update(String(email).trim().toLowerCase()).digest('hex').slice(0, 16);

const MINUTE = 60;
const HOUR = 60 * MINUTE;

const minutesText = (sec) => {
  const min = Math.max(1, Math.ceil(sec / 60));
  return min >= 60 ? `${Math.ceil(min / 60)} hour${min > 60 ? 's' : ''}` : `${min} minute${min === 1 ? '' : 's'}`;
};

// Campus Wi-Fi reaches the portal through one NAT gateway (a private address), so hundreds of
// students can share an IP. Per-IP rules skip private addresses; the per-email rules and the OTP
// attempt cap still apply to them.
export const isPrivateIp = (ip) => {
  const v4 = String(ip || '').replace(/^::ffff:/, '');
  return /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(v4) || v4 === '::1' || /^f[cd]/i.test(v4);
};

// rules: [{ by: 'ip' | 'email', max, windowSec }]. The request is refused if any rule is over.
export function rateLimit(name, rules, { message = 'Too many attempts.' } = {}) {
  return async (req, res, next) => {
    try {
      const store = kv();
      for (const rule of rules) {
        let id;
        if (rule.by === 'ip') {
          id = req.ip || req.socket?.remoteAddress || 'unknown';
          if (isPrivateIp(id)) continue;
        }
        else {
          const email = req.body?.email;
          if (typeof email !== 'string' || !email.trim()) continue;
          id = emailKey(email);
        }
        const key = `rl:${name}:${rule.by}:${id}`;
        const count = await store.incr(key, rule.windowSec);
        if (count > rule.max) {
          const ttl = await store.ttl(key);
          const retryAfter = ttl > 0 ? ttl : rule.windowSec;
          res.set('Retry-After', String(retryAfter));
          return res.status(429).json({
            success: false,
            error: 'RATE_LIMITED',
            message: `${message} Please try again in ${minutesText(retryAfter)}.`,
          });
        }
      }
    } catch (err) {
      // The store already falls back to memory; reaching here is unexpected. Don't lock people out.
      console.error('[auth] rate limit check failed', err);
    }
    return next();
  };
}

export const loginLimit = rateLimit('login', [
  { by: 'ip', max: 30, windowSec: 15 * MINUTE },
  { by: 'email', max: 10, windowSec: 15 * MINUTE },
], { message: 'Too many sign-in attempts.' });

export const otpSendLimit = rateLimit('otp-send', [
  // Mobile networks put many people behind one public IP, so the IP cap is looser than the email one.
  { by: 'ip', max: 20, windowSec: HOUR },
  { by: 'email', max: 3, windowSec: HOUR },
], { message: 'Too many OTP requests.' });

export const otpVerifyLimit = rateLimit('otp-verify', [
  { by: 'ip', max: 30, windowSec: 15 * MINUTE },
], { message: 'Too many attempts.' });

// Wrong OTPs allowed per issued OTP; the next wrong one deletes it, so a new OTP must be requested.
export const OTP_MAX_FAILURES = 5;

// Records a wrong OTP for this verification row. Returns true once the OTP should be discarded.
export async function otpFailed(verificationId, ttlSec = HOUR) {
  const count = await kv().incr(`otpfail:${verificationId}`, ttlSec);
  return count >= OTP_MAX_FAILURES;
}
