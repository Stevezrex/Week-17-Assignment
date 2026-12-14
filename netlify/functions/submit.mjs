// Final submission and log out. Marking happens here.
import { handler, requireLearner, Fail } from '../lib/core.mjs';
import { update, read, key, merge, finalize, release, current } from '../lib/attempts.mjs';

export default handler(async (body) => {
  const learner = await requireLearner(body.token);
  const n = learner.activeAttempt;
  if (!n) return { submitted: true, attemptsUsed: learner.attemptsUsed };
  const r = await update(key(learner.id, n), (a) => {
    if (a.status !== 'open') return { keep: true };
    // A stale copy is ignored; the latest saved answers are submitted instead.
    if (current(a, body)) merge(a, body.answers, body.stage);
    finalize(a, body.source === 'logout' ? 'logout' : 'learner');
    return { data: a };
  });
  if (!r) throw new Fail(409, 'submitted');
  await release(learner.id, n);
  return { submitted: true, attemptsUsed: learner.attemptsUsed };
});

export const config = { path: '/api/submit' };
