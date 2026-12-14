import { handler, json } from '../lib/core.mjs';
import { login, logoutCookie, requireAssessor } from '../lib/assessor.mjs';

export default handler(async (body, req, context) => {
  // Tells the page whether to show the sign in form. Reads no records.
  if (body.action === 'check') {
    try { requireAssessor(req); return { signedIn: true }; } catch (e) { if (e.status === 401) return { signedIn: false }; throw e; }
  }
  if (body.action === 'logout') return json({ ok: true }, 200, { 'set-cookie': logoutCookie });
  const cookie = await login(body.passcode, context?.ip);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
});

export const config = { path: '/api/assessor-login' };
