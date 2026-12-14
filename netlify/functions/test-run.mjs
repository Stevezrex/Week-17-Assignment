// Stage 4: the new starter works through the saved SOP and dispatch sheet.
import { handler, requireLearner, Fail } from '../lib/core.mjs';
import { update, key, merge, guardOpen, runsView } from '../lib/attempts.mjs';

const snap = (r) => JSON.stringify([r.work, r.sheet]);

export default handler(async (body) => {
  const learner = await requireLearner(body.token);
  if (!learner.activeAttempt) throw new Fail(409, 'submitted');
  const r = await update(key(learner.id, learner.activeAttempt), (a) => {
    if (guardOpen(a, body) === 'repeat') return { keep: true };
    if (a.stage > 4) throw new Fail(409, 'locked');
    merge(a, body.answers, Math.max(4, a.stage));
    a.answers.s4 ??= {};
    const base = { work: structuredClone(a.answers.s2 ?? {}), sheet: structuredClone(a.answers.s3 ?? {}) };
    if (!a.runs.length) {
      a.runs.push({ ...base, at: new Date().toISOString() });
      a.answers.s4.work ??= base.work;
      a.answers.s4.sheet ??= base.sheet;
    } else if (body.kind === 'retest') {
      if (a.runs.length >= 3) throw new Fail(409, 'no_retests');
      const next = { work: structuredClone(a.answers.s4.work ?? base.work), sheet: structuredClone(a.answers.s4.sheet ?? base.sheet) };
      if (snap(next) === snap(a.runs.at(-1))) throw new Fail(409, 'unchanged');
      a.runs.push({ ...next, at: new Date().toISOString() });
    }
    a.revision += 1;
    a.lastSaveId = String(body.saveId ?? '').slice(0, 40) || null;
    a.updatedAt = new Date().toISOString();
    return { data: a };
  });
  if (!r) throw new Fail(409, 'submitted');
  return { revision: r.data.revision, stage: r.data.stage, answers: r.data.answers, ...runsView(r.data) };
});

export const config = { path: '/api/test-run' };
