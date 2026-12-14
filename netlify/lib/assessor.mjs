// Assessor session cookie and bounded lockout.
import { createHash, timingSafeEqual } from 'node:crypto';
import { Fail, sign, verify, hash } from './core.mjs';
import { read, put } from './store.mjs';

const HOURS = 8;
const LIMIT = 5;
const WINDOW = 15 * 60 * 1000;
const COOKIE = 'hw_assessor';

export async function login(passcode, ip) {
  const set = process.env.ASSESSOR_PASSCODE;
  if (!set || set.length < 16) throw new Fail(503, 'not_configured');
  const k = `lock/${hash(ip || 'unknown')}`;
  const now = Date.now();
  const rec = (await read(k))?.data ?? { fails: 0, first: now, until: 0 };
  if (rec.until > now) throw new Fail(429, 'locked', { minutes: Math.ceil((rec.until - now) / 60000) });
  const a = createHash('sha256').update(String(passcode ?? '')).digest();
  const b = createHash('sha256').update(set).digest();
  if (!timingSafeEqual(a, b)) {
    if (now - rec.first > WINDOW) { rec.fails = 0; rec.first = now; }
    rec.fails += 1;
    if (rec.fails >= LIMIT) { rec.until = now + WINDOW; rec.fails = 0; }
    await put(k, rec);
    throw new Fail(401, 'passcode');
  }
  await put(k, { fails: 0, first: now, until: 0 });
  return `${COOKIE}=${sign({ a: 1, exp: now + HOURS * 3600000 })}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${HOURS * 3600}`;
}
export const logoutCookie = `${COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function requireAssessor(req) {
  const m = (req.headers.get('cookie') ?? '').match(new RegExp(`${COOKIE}=([^;]+)`));
  if (!m || !verify(m[1])?.a) throw new Fail(401, 'session_ended');
}
