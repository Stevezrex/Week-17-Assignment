// One reset per attempt.
import { handler, requireLearner, Fail } from '../lib/core.mjs';
import { update, key, view } from '../lib/attempts.mjs';

export default handler(async (body) => {
  const learner = await requireLearner(body.token);
  if (!learner.activeAttempt) throw new Fail(409, 'submitted');
  const r = await update(key(learner.id, learner.activeAttempt), (a) => {
    if (a.status !== 'open') throw new Fail(409, 'submitted');
    if (a.resetUsed) throw new Fail(409, 'reset_used');
    Object.assign(a, { resetUsed: true, answers: {}, runs: [], stage: 1, revision: a.revision + 1, lastSaveId: null, updatedAt: new Date().toISOString() });
    return { data: a };
  });
  if (!r) throw new Fail(409, 'submitted');
  return { attempt: view(r.data) };
});

export const config = { path: '/api/reset' };
