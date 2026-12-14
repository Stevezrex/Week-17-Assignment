// Continue and idle checkpoint saves.
import { handler, requireLearner, Fail } from '../lib/core.mjs';
import { update, key, merge, guardOpen } from '../lib/attempts.mjs';

export default handler(async (body) => {
  const learner = await requireLearner(body.token);
  if (!learner.activeAttempt) throw new Fail(409, 'submitted');
  const r = await update(key(learner.id, learner.activeAttempt), (a) => {
    if (guardOpen(a, body) === 'repeat') return { keep: true };
    merge(a, body.answers, body.stage);
    a.revision += 1;
    a.lastSaveId = String(body.saveId ?? '').slice(0, 40) || null;
    a.updatedAt = new Date().toISOString();
    return { data: a };
  });
  if (!r) throw new Fail(409, 'submitted');
  return { revision: r.data.revision, stage: r.data.stage };
});

export const config = { path: '/api/save' };
