// Small key-value store for short-lived counters and flags (auth rate limits, OTP attempt counts,
// the lastseen throttle). Backed by Redis when REDIS_URL is set, else by process memory.
//
// Redis is optional by design: every Redis call has a short timeout, and if it fails the same call
// is answered from memory, so an outage degrades limits to per-process instead of breaking login.
// Every key written here carries a TTL.
import Redis from 'ioredis';

const now = () => Date.now();

export function createMemoryStore({ maxKeys = 50_000 } = {}) {
  const map = new Map();
  const live = (key) => {
    const entry = map.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now()) { map.delete(key); return undefined; }
    return entry;
  };
  const put = (key, value, ttlSec) => {
    if (!map.has(key) && map.size >= maxKeys) {
      // Full: drop expired keys, then the oldest entries (Map keeps insertion order).
      sweep();
      for (const k of map.keys()) { if (map.size < maxKeys) break; map.delete(k); }
    }
    map.set(key, { value, expiresAt: now() + ttlSec * 1000 });
  };
  const sweep = () => { const t = now(); for (const [k, e] of map) if (e.expiresAt <= t) map.delete(k); };
  const timer = setInterval(sweep, 60_000);
  timer.unref?.();

  return {
    kind: 'memory',
    async incr(key, ttlSec) {
      const entry = live(key);
      if (entry) { entry.value += 1; return entry.value; }
      put(key, 1, ttlSec);
      return 1;
    },
    async ttl(key) {
      const entry = live(key);
      return entry ? Math.max(1, Math.ceil((entry.expiresAt - now()) / 1000)) : -2;
    },
    async get(key) { return live(key)?.value ?? null; },
    async set(key, value, ttlSec) { put(key, value, ttlSec); },
    async setNx(key, ttlSec) {
      if (live(key)) return false;
      put(key, 1, ttlSec);
      return true;
    },
    async del(key) { map.delete(key); },
    clear() { map.clear(); },
  };
}

export function createRedisStore(client, fallback = createMemoryStore(), { log = console } = {}) {
  let lastWarn = 0;
  const guard = (name, viaRedis, viaMemory) => async (...args) => {
    try {
      return await viaRedis(...args);
    } catch (err) {
      if (now() - lastWarn > 60_000) {
        lastWarn = now();
        log.warn?.(`[kv] Redis ${name} failed, using memory: ${err.message}`);
      }
      return viaMemory(...args);
    }
  };

  return {
    kind: 'redis',
    fallback,
    incr: guard('incr', async (key, ttlSec) => {
      // NX: only the first increment of a window sets the expiry.
      const [[e1, count], [e2]] = await client.multi().incr(key).expire(key, ttlSec, 'NX').exec();
      if (e1 || e2) throw e1 || e2;
      return count;
    }, fallback.incr),
    ttl: guard('ttl', (key) => client.ttl(key), fallback.ttl),
    get: guard('get', (key) => client.get(key), fallback.get),
    set: guard('set', async (key, value, ttlSec) => { await client.set(key, String(value), 'EX', ttlSec); }, fallback.set),
    setNx: guard('setNx', async (key, ttlSec) => (await client.set(key, '1', 'EX', ttlSec, 'NX')) === 'OK', fallback.setNx),
    del: guard('del', async (key) => { await client.del(key); }, fallback.del),
  };
}

let store = null;
let client = null;

function connect() {
  const url = process.env.REDIS_URL;
  if (!url) return createMemoryStore();
  client = new Redis(url, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    commandTimeout: 200,
    // Keep retrying in the background (capped at 5s); calls fall back to memory meanwhile.
    retryStrategy: (times) => Math.min(times * 500, 5000),
  });
  client.on('error', () => { /* reported per call by the store, rate-limited */ });
  client.connect().catch(() => { /* retryStrategy keeps trying */ });
  return createRedisStore(client);
}

export function kv() {
  if (!store) store = connect();
  return store;
}

// 'redis' when connected, 'memory' when Redis is unset or currently unreachable.
export function kvStatus() {
  kv();
  return client && client.status === 'ready' ? 'redis' : 'memory';
}

// Tests: swap the store (e.g. a fresh memory store) or reset to the default.
export function setKvForTests(next) { store = next; }
