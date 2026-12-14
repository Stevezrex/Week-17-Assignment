// Shared request handling, identity and sessions.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { read, create, update } from './store.mjs';

export class Fail extends Error {
  constructor(status, code, extra) { super(code); this.status = status; this.code = code; this.extra = extra; }
}
export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

export function handler(fn) {
  return async (req, context) => {
    try {
      if (req.method !== 'POST') throw new Fail(405, 'method');
      const origin = req.headers.get('origin');
      if (origin && new URL(origin).host !== new URL(req.url).host) throw new Fail(403, 'origin');
      if (!(req.headers.get('content-type') ?? '').includes('application/json')) throw new Fail(415, 'type');
      const text = await req.text();
      if (text.length > 300000) throw new Fail(413, 'size');
      let body;
      try { body = JSON.parse(text || '{}'); } catch { throw new Fail(400, 'json'); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Fail(400, 'body');
      const out = await fn(body, req, context);
      return out instanceof Response ? out : json(out);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.code, ...(e.extra ?? {}) }, e.status);
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  };
}

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Fail(503, 'not_configured');
  return s;
};
export const hash = (v) => createHash('sha256').update(v).digest('hex').slice(0, 32);
export const newId = () => randomBytes(12).toString('hex');
export const sign = (obj) => {
  const body = Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${body}.${createHmac('sha256', secret()).update(body).digest('base64url')}`;
};
export function verify(token) {
  const [body, mac] = String(token ?? '').split('.');
  if (!body || !mac) return null;
  const want = Buffer.from(createHmac('sha256', secret()).update(body).digest('base64url'));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const o = JSON.parse(Buffer.from(body, 'base64url').toString());
    return o.exp > Date.now() ? o : null;
  } catch { return null; }
}

// "Obi, Ada" and "ada obi" are the same name.
export const normName = (n) => String(n).normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/['’.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').sort().join(' ');
export const normEmail = (e) => String(e).trim().toLowerCase();

export async function identify(rawName, rawEmail) {
  const name = String(rawName ?? '').trim().replace(/\s+/g, ' ');
  const email = normEmail(rawEmail ?? '');
  const nn = normName(name);
  if (name.length < 3 || name.length > 80 || !nn) throw new Fail(400, 'name');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Fail(400, 'email');
  const nk = `name/${hash(nn)}`;
  const ek = `email/${hash(email)}`;
  for (let i = 0; i < 4; i++) {
    const [byName, byEmail] = await Promise.all([read(nk), read(ek)]);
    const nid = byName?.data.learnerId;
    const eid = byEmail?.data.learnerId;
    if (nid && eid) {
      if (nid !== eid) throw new Fail(409, 'identity');
      return nid;
    }
    if (eid) return eid;
    if (nid) {
      if (!(await create(ek, { learnerId: nid }))) continue;
      await update(`learner/${nid}`, (l) => { if (!l.emails.includes(email)) l.emails.push(email); return { data: l }; });
      return nid;
    }
    const id = newId();
    await create(`learner/${id}`, { id, name, primaryEmail: email, emails: [email], registeredAt: new Date().toISOString(), attemptsUsed: 0, activeAttempt: null, sessionId: null });
    if (!(await create(nk, { learnerId: id }))) continue;
    if (!(await create(ek, { learnerId: id }))) continue;
    return id;
  }
  throw new Fail(409, 'identity');
}

export async function requireLearner(token) {
  const t = verify(token);
  if (!t?.l) throw new Fail(401, 'session_ended');
  const rec = await read(`learner/${t.l}`);
  if (!rec || rec.data.sessionId !== t.s) throw new Fail(401, 'session_ended');
  return rec.data;
}
