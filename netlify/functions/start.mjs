// Start shift: consumes one attempt.
import { handler, requireLearner, Fail } from '../lib/core.mjs';
import { update, create, read, key, fresh, view, release, MAX_ATTEMPTS } from '../lib/attempts.mjs';

export default handler(async (body) => {
  const learner = await requireLearner(body.token);
  if (learner.activeAttempt) {
    const prior = await read(key(learner.id, learner.activeAttempt));
    if (prior?.data.status === 'submitted') await release(learner.id, learner.activeAttempt);
  }
  const r = await update(`learner/${learner.id}`, (l) => {
    if (l.activeAttempt) return { keep: true, result: l.activeAttempt };
    if (l.attemptsUsed >= MAX_ATTEMPTS) throw new Fail(409, 'no_attempts');
    l.attemptsUsed += 1;
    l.activeAttempt = l.attemptsUsed;
    return { data: l, result: l.activeAttempt };
  });
  const n = r.result;
  await create(key(learner.id, n), fresh(learner.id, n, new Date().toISOString()));
  const a = (await read(key(learner.id, n))).data;
  return { attemptsUsed: r.data.attemptsUsed, attempt: view(a) };
});

export const config = { path: '/api/start' };
