import { state, learnerKey, change } from './store.js';
import { select, radios } from './dom.js';

export let C = null;
export let POOLS = null;

export async function loadContent() {
  if (C) return;
  const get = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error('load'); return r.json(); };
  [C, POOLS] = await Promise.all([get('/data/content.json'), get('/data/orders.json')]);
}

function seedFrom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function shuffled(field, list) {
  let x = seedFrom(`${learnerKey()}|${state.attempt?.n}|${field}`) || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export const money = (n) => `₦${Number(n).toLocaleString('en-NG')}`;
export const textOf = (list, id) => list?.find((o) => o.id === id)?.t ?? null;
export const same = (strings) => strings.map((t) => [t, t]);

const ans = () => state.attempt.answers;
export const part = (k) => ans()[k] ?? {};

export function put(stageKey, mutate) {
  change((a) => { a[stageKey] ??= {}; mutate(a[stageKey]); });
}

const LONG = 44;

export function bank({ id, label, list, value, onChange, disabled, order = 'shuffle', cards }) {
  const items = order === 'shuffle' ? shuffled(id, list)
    : order === 'number' ? [...list].sort((a, b) => parseFloat(a.t.replace(/[^\d.]/g, '')) - parseFloat(b.t.replace(/[^\d.]/g, '')))
      : order === 'date' ? [...list].sort((a, b) => Date.parse(a.t.replace(/^\w+ /, '')) - Date.parse(b.t.replace(/^\w+ /, '')))
        : list;
  const options = items.map((o) => [o.id, o.t]);
  const asCards = cards ?? list.some((o) => o.t.length > LONG);
  return asCards
    ? radios({ id, legend: label, options, value, onChange, disabled })
    : select({ id, label, options, value, onChange, disabled });
}

export const filled = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== '');
export const countFilled = (values) => values.filter(filled).length;
