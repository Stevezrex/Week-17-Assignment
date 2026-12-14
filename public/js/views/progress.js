import { C, POOLS, part, textOf, filled, countFilled } from '../lib/util.js';
import { drawSample } from '../sample.js';

export function stepState(work, id) {
  const block = C.blocks.find((b) => b.id === id);
  const s = work.steps?.[id] ?? {};
  const need = block.crit ? [s.role, s.record, s.crit, s.fail] : [s.role, s.record];
  const n = countFilled(need);
  return n === need.length ? 'full' : n ? 'part' : 'none';
}
export function lineState(sheet, id) {
  const s = sheet.items?.[id] ?? {};
  const n = countFilled([s.ev, s.fa]);
  return n === 2 ? 'full' : n ? 'part' : 'none';
}
export const sopDone = (w) => (w.order ?? []).filter((id) => stepState(w, id) === 'full').length;
export const sheetDone = (s) => (s.order ?? []).filter((id) => lineState(s, id) === 'full').length;
export const fallbackDone = (w) => C.fallback.filter((f) => w.fallback?.[f.id]).length;

export function currentSample() {
  const p = part('s5');
  return drawSample(p, POOLS, textOf(C.s5.method, p.method), textOf(C.s5.size, p.size));
}
export const inspected = (r) => r?.d === 'none' || (r?.d === 'defect' && r.cats?.length > 0);

const sum = (...pairs) => pairs.reduce((a, [n, of]) => [a[0] + n, a[1] + of], [0, 0]);
const all = (obj, keys) => [countFilled(keys.map((k) => obj[k])), keys.length];

export function counts(stage) {
  const a = (n) => part(`s${n}`);
  if (stage === 1) {
    const s = a(1);
    return sum(all(s, ['owner', 'trigger', 'end', 'outScope', 'srcName', 'srcPay', 'srcCode']), [countFilled(C.s1.practices.map((p) => s.practices?.[p.id])), C.s1.practices.length]);
  }
  if (stage === 2) return sum([sopDone(a(2)), 9], [fallbackDone(a(2)), 4]);
  if (stage === 3) {
    const s = a(3);
    const matrix = C.s3.matrix.reduce((n, m) => n + countFilled(['approver', 'evidence', 'alternate'].map((k) => s.matrix?.[m.id]?.[k])), 0);
    return sum([sheetDone(s), 8], [matrix, 12], [countFilled(C.s3.lanes.map((l) => s.lanes?.[l.id])), 5], [filled(s.comp) ? 1 : 0, 1]);
  }
  if (stage === 4) {
    const s = a(4);
    return sum(all(s.sub ?? {}, ['version', 'status', 'approver']), [s.sent ? 1 : 0, 1]);
  }
  if (stage === 5) {
    const s = a(5);
    return sum(all(s, ['population', 'unit', 'frame', 'coverage', 'method', 'size', 'reasons', 'frequency', 'checks', 'checker', 'record', 'trigger']),
      [countFilled(['Website', 'WhatsApp', 'Instagram'].map((c) => s.alloc?.[c])), 3]);
  }
  if (stage === 6) {
    const s = a(6);
    const rows = currentSample();
    const done = rows.filter((o) => inspected(s.results?.[o.ref])).length;
    const log = C.categories.reduce((n, c) => n + countFilled([s.errorLog?.[c]?.type, s.errorLog?.[c]?.grade]), 0);
    return sum([done, rows.length], all(s, ['basis', 'trigger', 'contain', 'widen', 'correction', 'verification', 'notification']), [log, 12]);
  }
  if (stage === 7) {
    const s = a(7);
    const bones = C.causes.reduce((n, c) => n + countFilled([s.fishbone?.[c.id]?.branch, s.fishbone?.[c.id]?.evidence]), 0);
    const chain = [0, 1, 2, 3].reduce((n, i) => n + countFilled([s.chain?.[i]?.statement, s.chain?.[i]?.label]), 0);
    const acts = (s.actions ?? []);
    const done = acts.filter((x) => x.owner && x.due && x.check).length;
    return sum([filled(s.pareto) ? 1 : 0, 1], [bones, 12], [chain, 8], [done, Math.max(1, acts.length)]);
  }
  const s = a(8);
  return all(s, ['basis', 'result', 'monitoring', 'crit', 'ev', 'fa', 'who', 'history', 'version', 'status', 'approver']);
}

export function progressText(stage) {
  if (stage === 2) return `${sopDone(part('s2'))} of 9 steps complete, ${fallbackDone(part('s2'))} of 4 fallback fields set`;
  if (stage === 4) return part('s4').sent ? 'Approval recorded' : 'Approval not requested';
  if (stage === 6) {
    const rows = currentSample();
    const done = rows.filter((o) => inspected(part('s6').results?.[o.ref])).length;
    const [n, of] = counts(6);
    return part('s6').closed ? `${n - done} of ${of - rows.length} response fields set` : `${done} of ${rows.length} records inspected`;
  }
  const [n, of] = counts(stage);
  return `${n} of ${of} fields set`;
}

export function trackerRows() {
  const s = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => part(`s${n}`));
  const stateOf = (n, of) => (n === 0 ? 'Not started' : n >= of ? 'Complete' : 'In progress');
  const s3 = s[2];
  const matrix = C.s3.matrix.reduce((n, m) => n + countFilled(['approver', 'evidence', 'alternate'].map((k) => s3.matrix?.[m.id]?.[k])), 0);
  const lanes = countFilled(C.s3.lanes.map((l) => s3.lanes?.[l.id])) + (s3.comp ? 1 : 0);
  const runsDone = s[3].work ? 1 : 0;
  return [
    ['Work order', stateOf(...counts(1))],
    ['SOP', stateOf(...counts(2))],
    ['Dispatch sheet', stateOf(sheetDone(s3), 8)],
    ['Approval routes', stateOf(matrix + lanes, 18)],
    ['Usability test', stateOf(runsDone + (s[3].sent ? 1 : 0), 2)],
    ['Approval of v1.0', stateOf(s[3].sent ? 1 : 0, 1)],
    ['Sampling plan', stateOf(...counts(5))],
    ['Inspection', state6()],
    ['Cause and action', stateOf(...counts(7))],
    ['Effectiveness review', stateOf(...counts(8))]
  ];
  function state6() { if (!s[5].results && !s[5].basis) return 'Not started'; const [n, of] = counts(6); return n >= of ? 'Complete' : 'In progress'; }
}
