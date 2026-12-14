// Returns only records that are new or changed since the assessor's cached copy.
import { handler } from '../lib/core.mjs';
import { requireAssessor } from '../lib/assessor.mjs';
import { list, read } from '../lib/store.mjs';

const learnerView = (l) => ({ id: l.id, name: l.name, primaryEmail: l.primaryEmail, emails: l.emails, registeredAt: l.registeredAt, attemptsUsed: l.attemptsUsed });
// Stage subtotals for marked attempts.
const stageMarks = (items) => (items ? [1, 2, 3, 4, 5, 6, 7, 8].map((n) => Math.round(10 * Object.entries(items).filter(([k]) => k.startsWith(`S${n}.`)).reduce((sum, [, v]) => sum + v, 0)) / 10) : null);
const attemptView = (a) => ({ stages: stageMarks(a.items),  learnerId: a.learnerId, n: a.n, status: a.status, source: a.source, stage: a.stage, startedAt: a.startedAt, submittedAt: a.submittedAt, score: a.score ?? null, checkpoint: a.checkpoint ?? null, criticalFailures: a.criticalFailures ?? [], result: a.result ?? null, version: a.revision });

export default handler(async (body, req) => {
  requireAssessor(req);
  const known = body.known && typeof body.known === 'object' ? body.known : {};
  const blobs = [...(await list('learner/')), ...(await list('attempt/'))];
  const changed = blobs.filter((b) => !b.etag || known[b.key] !== b.etag);
  const records = [];
  for (let i = 0; i < changed.length; i += 12) {
    const part = await Promise.all(changed.slice(i, i + 12).map(async (b) => {
      const r = await read(b.key);
      if (!r) return null;
      return { key: b.key, etag: b.etag, data: b.key.startsWith('learner/') ? learnerView(r.data) : attemptView(r.data) };
    }));
    records.push(...part.filter(Boolean));
  }
  return { keys: blobs.map((b) => b.key), records };
});

export const config = { path: '/api/assessor-data' };
