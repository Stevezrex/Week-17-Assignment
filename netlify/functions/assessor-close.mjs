// Close every active attempt from its latest saved answers.
import { handler } from '../lib/core.mjs';
import { requireAssessor } from '../lib/assessor.mjs';
import { list, read, update } from '../lib/store.mjs';
import { finalize } from '../lib/attempts.mjs';

export default handler(async (body, req) => {
  requireAssessor(req);
  // Read and close in batches so a full class stays inside the function time limit.
  const inBatches = async (items, fn) => {
    const out = [];
    for (let i = 0; i < items.length; i += 12) out.push(...(await Promise.all(items.slice(i, i + 12).map(fn))));
    return out;
  };
  const open = (await inBatches(await list('attempt/'), async (b) => {
    const r = await read(b.key);
    return r?.data.status === 'open' ? { key: b.key, learnerId: r.data.learnerId, n: r.data.n } : null;
  })).filter(Boolean);
  if (!body.confirm) return { open: open.length };
  const closed = (await inBatches(open, async (o) => {
    const r = await update(o.key, (a) => {
      if (a.status !== 'open') return { keep: true, result: false };
      finalize(a, 'assessor');
      return { data: a, result: true };
    });
    await update(`learner/${o.learnerId}`, (l) => { if (l.activeAttempt === o.n) l.activeAttempt = null; l.sessionId = null; return { data: l }; });
    return r?.result === true;
  })).filter(Boolean).length;
  return { closed };
});

export const config = { path: '/api/assessor-close' };
