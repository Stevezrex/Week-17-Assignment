// Attempt records: validation, stage locking, test runs and final marking.
import { Fail } from './core.mjs';
import { read, update, create } from './store.mjs';
import { runEngine } from './engine.mjs';
import { mark, findingCap } from './marking.mjs';
import pools from './pools.mjs';

export const MAX_ATTEMPTS = 3;
export const key = (learnerId, n) => `attempt/${learnerId}/${n}`;
const STAGE_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];

function clean(v, depth = 0) {
  if (depth > 7) return null;
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') return v.slice(0, 240);
  if (Array.isArray(v)) return v.slice(0, 120).map((x) => clean(x, depth + 1));
  if (typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).slice(0, 200)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      o[k.slice(0, 80)] = clean(v[k], depth + 1);
    }
    return o;
  }
  return null;
}
const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// Stages already completed on the server are locked.
export function merge(attempt, answers, stage) {
  const inc = plain(clean(answers));
  const asked = Number.isInteger(stage) ? Math.min(8, Math.max(attempt.stage, stage)) : attempt.stage;
  STAGE_KEYS.forEach((k, i) => {
    if (i + 1 >= attempt.stage && inc[k] !== undefined) attempt.answers[k] = plain(inc[k]);
  });
  attempt.stage = asked;
}

export function runsView(attempt) {
  if (!attempt.runs.length) return { runs: [], cap: 12 };
  const results = attempt.runs.map((r) => runEngine(r.work, r.sheet));
  return { runs: results.map((r, i) => ({ n: i + 1, at: attempt.runs[i].at, sheets: r.sheets })), cap: findingCap(results[0].problems.length) };
}

export const view = (a) => ({ n: a.n, status: a.status, revision: a.revision, stage: a.stage, answers: a.answers, resetUsed: a.resetUsed, ...runsView(a) });

export const fresh = (learnerId, n, now) => ({ learnerId, n, status: 'open', source: null, revision: 0, stage: 1, answers: {}, runs: [], startedAt: now, submittedAt: null, resetUsed: false, lastSaveId: null, updatedAt: now });

// True when the device copy builds on the latest server record, including a save whose reply was lost.
export const current = (a, body) => body.baseRevision === a.revision || (!!body.prevSaveId && body.prevSaveId === a.lastSaveId);

export function guardOpen(a, body) {
  if (a.status !== 'open') throw new Fail(409, 'submitted');
  if (body.saveId && body.saveId === a.lastSaveId) return 'repeat';
  if (!current(a, body)) throw new Fail(409, 'stale', { revision: a.revision });
  return 'new';
}

export function finalize(a, source) {
  const m = mark({ ...a, pools });
  Object.assign(a, { status: 'submitted', source, submittedAt: new Date().toISOString(), score: m.score, items: m.items, checkpoint: m.checkpoint, criticalFailures: m.criticalFailures, result: m.result });
  a.revision += 1;
  a.updatedAt = a.submittedAt;
}

export async function activeAttempt(learner) {
  if (!learner.activeAttempt) return null;
  const r = await read(key(learner.id, learner.activeAttempt));
  return r?.data ?? null;
}

export async function release(learnerId, n) {
  await update(`learner/${learnerId}`, (l) => { if (l.activeAttempt === n) l.activeAttempt = null; return { data: l }; });
}

export { create, update, read };
