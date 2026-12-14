import { api, ApiError } from './api.js';

const KEY = 'hearthwell.w17';
const IDLE_MS = 10 * 60 * 1000;

export const state = { token: null, name: '', attemptsUsed: 0, attempt: null, view: 1, seen: {}, saveState: 'saved', pending: [], dirty: false };
const hooks = { saveState: () => {}, fatal: () => {} };
export const on = (name, fn) => { hooks[name] = fn; };

let version = 0;
let queue = Promise.resolve();
let idleTimer = null;
const rid = () => [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(16).padStart(2, '0')).join('');

export function learnerKey() {
  try { return JSON.parse(atob(state.token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).l; } catch { return ''; }
}

function setSave(v) { state.saveState = v; hooks.saveState(v); }

export function readLocal() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
}
export function persist() {
  const a = state.attempt;
  const copy = { token: state.token, name: state.name, seen: state.seen, view: state.view, pending: state.pending, dirty: state.dirty,
    attempt: a ? { n: a.n, revision: a.revision, stage: a.stage, answers: a.answers } : null };
  try { localStorage.setItem(KEY, JSON.stringify(copy)); } catch { }
}
export function forget() {
  try { localStorage.removeItem(KEY); } catch { }
  Object.assign(state, { token: null, name: '', attemptsUsed: 0, attempt: null, view: 1, seen: {}, pending: [], dirty: false });
  clearTimeout(idleTimer);
}

export function adopt(res) {
  if (res.token) state.token = res.token;
  if (res.name) state.name = res.name;
  state.attemptsUsed = res.attemptsUsed ?? state.attemptsUsed;
  const a = res.attempt;
  const local = readLocal();
  const same = a && local?.attempt && local.attempt.n === a.n && local.name === state.name;
  state.attempt = a;
  state.dirty = false;
  state.pending = [];
  state.seen = same ? local.seen ?? {} : {};
  state.view = a?.stage ?? 1;
  if (same && local.dirty && local.attempt.revision === a.revision) {
    a.answers = local.attempt.answers;
    a.stage = Math.max(a.stage, local.attempt.stage);
    state.view = Math.min(local.view ?? a.stage, a.stage);
    state.dirty = true;
    state.pending = local.pending ?? [];
  } else if (same) state.view = Math.min(local.view ?? a.stage, a.stage);
  setSave('saved');
  persist();
  activity();
}

export function change(mutate) {
  mutate(state.attempt.answers);
  version += 1;
  state.dirty = true;
  persist();
  activity();
}

export function activity() {
  clearTimeout(idleTimer);
  if (!state.attempt) return;
  idleTimer = setTimeout(() => { if (state.dirty) save(); }, IDLE_MS);
}

async function onBase(path, body) {
  const ids = state.pending.length ? [...state.pending].reverse() : [null];
  let stale;
  for (const prevSaveId of ids) {
    try { return await api(path, { ...body, token: state.token, baseRevision: state.attempt.revision, prevSaveId }); }
    catch (e) { if (e.code !== 'stale') throw e; stale = e; }
  }
  throw stale;
}

function failed(e, saveId) {
  if (e instanceof ApiError && e.offline) {
    if (saveId) state.pending = [...state.pending, saveId].slice(-4);
    persist();
    setSave('waiting');
    return;
  }
  setSave('saved');
  hooks.fatal(e);
}

const serial = (fn) => { const next = queue.then(fn, fn); queue = next.catch(() => {}); return next; };

export const save = () => serial(async () => {
  const a = state.attempt;
  if (!a || a.status !== 'open' || !state.dirty) return true;
  const sent = version;
  const saveId = rid();
  setSave('saving');
  try {
    const r = await onBase('save', { answers: a.answers, stage: a.stage, saveId });
    a.revision = r.revision;
    state.pending = [];
    if (version === sent) state.dirty = false;
    persist();
    setSave('saved');
    return true;
  } catch (e) { failed(e, saveId); return false; }
});

export const testRun = (kind) => serial(async () => {
  const a = state.attempt;
  const sent = version;
  const saveId = rid();
  setSave('saving');
  try {
    const r = await onBase('test-run', { answers: a.answers, saveId, kind });
    a.revision = r.revision;
    a.stage = r.stage;
    a.runs = r.runs;
    a.cap = r.cap;
    if (version === sent) { a.answers = r.answers; state.dirty = false; }
    state.pending = [];
    persist();
    setSave('saved');
    return { ok: true };
  } catch (e) {
    if (e.code === 'unchanged' || e.code === 'no_retests') { setSave('saved'); return { ok: false, code: e.code }; }
    failed(e, saveId);
    return { ok: false, code: e.code };
  }
});

export async function submit(source) {
  clearTimeout(idleTimer);
  if (state.dirty && !(await save())) return false;
  return serial(async () => {
    setSave('saving');
    try {
      const r = await api('submit', { token: state.token, answers: state.attempt.answers, stage: state.attempt.stage, baseRevision: state.attempt.revision, source });
      state.attemptsUsed = r.attemptsUsed;
      state.attempt = null;
      state.dirty = false;
      state.pending = [];
      persist();
      setSave('submitted');
      return true;
    } catch (e) { failed(e); return false; }
  });
}

export const reset = () => serial(async () => {
  setSave('saving');
  try {
    const r = await api('reset', { token: state.token });
    state.attempt = r.attempt;
    state.view = 1;
    state.seen = {};
    state.dirty = false;
    state.pending = [];
    persist();
    setSave('saved');
    return true;
  } catch (e) { failed(e); return false; }
});

export function listen() {
  addEventListener('online', () => { if (state.saveState === 'waiting') save(); });
  for (const type of ['pointerdown', 'keydown', 'input']) addEventListener(type, activity, { passive: true, capture: true });
}
