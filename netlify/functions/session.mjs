// Sign in and resume. Signing in consumes no attempt.
import { handler, identify, newId, sign, requireLearner, Fail } from '../lib/core.mjs';
import { update, activeAttempt, view } from '../lib/attempts.mjs';

export default handler(async (body) => {
  if (body.action === 'resume') {
    const learner = await requireLearner(body.token);
    const a = await activeAttempt(learner);
    return { name: learner.name, attemptsUsed: learner.attemptsUsed, attempt: a && a.status === 'open' ? view(a) : null };
  }
  const id = await identify(body.name, body.email);
  const sessionId = newId();
  const r = await update(`learner/${id}`, (l) => { l.sessionId = sessionId; return { data: l }; });
  if (!r) throw new Fail(500, 'server');
  const learner = r.data;
  const a = await activeAttempt(learner);
  const token = sign({ l: id, s: sessionId, exp: Date.now() + 30 * 864e5 });
  return { token, name: learner.name, attemptsUsed: learner.attemptsUsed, attempt: a && a.status === 'open' ? view(a) : null };
});

export const config = { path: '/api/session' };
