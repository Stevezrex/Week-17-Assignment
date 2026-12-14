// Server marking, out of 120. No negative marks: a wrong selection earns nothing.
import K from './keys.mjs';
import C from './content.mjs';
import { runEngine, byAlias } from './engine.mjs';
import { drawSample, CHANNELS } from '../../public/js/sample.js';

const meta = (g, id) => (id ? K.groups[g]?.meta[id] : undefined);
const isKey = (g, id) => !!meta(g, id)?.k;
const textIn = (list, id) => list.find((o) => o.id === id)?.t;
const sameSet = (a, b) => a.length === b.length && new Set([...a, ...b]).size === a.length;
const uniq = (a) => [...new Set(Array.isArray(a) ? a : [])];
const alias = (id) => K.blocks[id]?.a;
const lineAlias = (id) => K.lines[id]?.a;
const CHAIN = { F1: ['B2', 'B7'], F2: ['B6', 'B7'], F3: ['B8'], F4: ['B4'], F5: ['B5'], F6: ['B3'] };

export const finalWork = (a, stage) => (stage >= 4 && a.s4?.work ? a.s4.work : a.s2 ?? {});
export const finalSheet = (a, stage) => (stage >= 4 && a.s4?.sheet ? a.s4.sheet : a.s3 ?? {});
// Fixed bands, so the limit does not tell the learner how many faults there are.
export const findingCap = (n) => (n <= 9 ? 12 : n <= 17 ? 20 : 40);

// Largest number of problems that can each be credited to its own logged line.
function matchFindings(problems, logged) {
  const taken = new Map();
  let hits = 0;
  problems.forEach((p, i) => {
    const seen = new Set();
    const place = (pi) => {
      for (const line of problems[pi].anchors) {
        if (seen.has(line) || !problems[pi].accept.includes(Number(logged[line]))) continue;
        seen.add(line);
        if (!taken.has(line) || place(taken.get(line))) { taken.set(line, pi); return true; }
      }
      return false;
    };
    if (place(i)) hits++;
  });
  return hits;
}

function closed(p, fin) {
  if (fin.problems.some((q) => q.case === p.case && q.unit === p.unit)) return false;
  const reached = fin.units[p.case] ?? [];
  if (p.unit.startsWith('absent:')) {
    const F = p.unit.slice(7);
    return reached.some((u) => CHAIN[F].includes(u)) && !fin.problems.some((q) => q.case === p.case && CHAIN[F].includes(q.unit));
  }
  if (p.unit.startsWith('fb:') || p.unit === 'omitted') return true;
  return reached.includes(p.unit);
}

export function mark(attempt) {
  const a = attempt.answers ?? {};
  const stage = attempt.stage ?? 1;
  const items = {};
  const set = (id, v) => { items[id] = Math.round(v * 1e6) / 1e6; };

  // Stage 1
  const s1 = a.s1 ?? {};
  set('S1.a', isKey('s1.owner', s1.owner) ? 0.6 : 0);
  set('S1.b', isKey('s1.trigger', s1.trigger) ? 0.9 : 0);
  set('S1.c', isKey('s1.end', s1.end) ? 0.9 : 0);
  set('S1.d', sameSet(uniq(s1.outScope), K.groups['s1.outScope'].key) ? 1.2 : 0);
  set('S1.e', ['srcName', 'srcPay', 'srcCode'].filter((f) => isKey(`s1.${f}`, s1[f])).length * 0.6);
  set('S1.f', Object.entries(K.practices).filter(([id, k]) => s1.practices?.[id] === k).length * 0.6);

  // Stage 2
  const s2 = a.s2 ?? {};
  const order = uniq(s2.order).filter((id) => K.blocks[id]).slice(0, 9);
  const chosen = order.filter((id) => !K.blocks[id].extra);
  set('S2.a', (3.6 * chosen.length) / 9);
  const seq = chosen.map(alias);
  const at = (x) => seq.indexOf(x);
  const has = (...x) => x.every((y) => at(y) >= 0);
  let groups = 0;
  if (has('B1', 'B9') && at('B1') === 0 && at('B9') === seq.length - 1) groups++;
  if (has('B1', 'B2', 'B3', 'B4', 'B5', 'B6') && at('B5') > at('B1') && ['B2', 'B3', 'B4', 'B5'].every((b) => at('B6') > at(b))) groups++;
  if (has('B6', 'B7', 'B8') && at('B7') > at('B6') && at('B8') > at('B7')) groups++;
  set('S2.b', 1.2 * groups);
  let role = 0, rec = 0, crit = 0, fail = 0;
  for (const id of chosen) {
    const B = K.blocks[id];
    const s = s2.steps?.[id] ?? {};
    if (s.role === B.role) role++;
    if (s.record === B.record) rec++;
    if (K.groups[`crit.${id}`]) { if (isKey(`crit.${id}`, s.crit)) crit++; if (isKey(`fail.${id}`, s.fail)) fail++; }
  }
  set('S2.c', 0.6 * role);
  set('S2.d', 0.6 * rec);
  set('S2.e', 1.2 * crit);
  set('S2.f', 1.2 * fail);
  set('S2.g', C.fallback.filter((f) => isKey(`fb.${f.id}`, s2.fallback?.[f.id])).length * 0.3);

  // Stage 3
  const s3 = a.s3 ?? {};
  const lorder = uniq(s3.order).filter((id) => K.lines[id]).slice(0, 8);
  const req = lorder.filter((id) => K.lines[id].req);
  set('S3.a', 0.3 * req.length);
  const ls = lorder.map(lineAlias);
  const li = (x) => ls.indexOf(x);
  let cons = 0;
  if (li('L1') === 0 && li('L2') === 1) cons++;
  if (['L3', 'L4', 'L5', 'L6', 'L7'].every((x) => li(x) >= 0) && ['L3', 'L4', 'L5', 'L6'].every((x) => li('L7') > li(x))) cons++;
  if (li('L8') >= 0 && li('L8') === ls.length - 1) cons++;
  set('S3.b', 0.4 * cons);
  set('S3.c', 0.6 * req.filter((id) => isKey(`ev.${id}`, s3.items?.[id]?.ev)).length);
  set('S3.d', 0.6 * req.filter((id) => isKey(`fa.${id}`, s3.items?.[id]?.fa)).length);
  let mx = 0;
  for (const [row, [ap, ev, alt]] of Object.entries(K.matrix)) {
    const r = s3.matrix?.[row] ?? {};
    mx += (r.approver === ap ? 0.3 : 0) + (r.evidence === ev ? 0.15 : 0) + (r.alternate === alt ? 0.15 : 0);
  }
  set('S3.e', mx);
  const l = s3.lanes ?? {};
  const apart = l.approve && l.approve !== l.prep && l.approve !== l.pay;
  set('S3.f', (apart ? Object.entries(K.lanes).filter(([k, v]) => l[k] === v).length * 0.12 : 0) + (isKey('s3.comp', s3.comp) ? 0.6 : 0));

  // Stage 4
  const runs = attempt.runs ?? [];
  const first = runs[0];
  const fin = first ? runEngine(finalWork(a, stage), finalSheet(a, stage)) : null;
  let s4a = 0, s4b = 0, s4c = 0;
  if (first) {
    const one = runEngine(first.work, first.sheet);
    const n = one.problems.length;
    const logged = Object.fromEntries(Object.entries(a.s4?.findings?.['1'] ?? {}).filter(([, v]) => Number(v) >= 1 && Number(v) <= 7).slice(0, findingCap(n)));
    s4a = n ? (6 * matchFindings(one.problems, logged)) / n : 6;
    s4b = n ? (6 * one.problems.filter((p) => closed(p, fin)).length) / n : 6;
    const done = Object.values(fin.completed).filter(Boolean).length;
    s4c = [0, 1.2, 2.4, 4.8][done];
  }
  set('S4.a', s4a);
  set('S4.b', s4b);
  set('S4.c', s4c);
  const sub = a.s4?.sub ?? {};
  set('S4.d', (isKey('s4.version', sub.version) && isKey('s4.status', sub.status) ? 1.2 : 0) + (isKey('s4.approver', sub.approver) ? 1.2 : 0));

  // Stage 5
  const p = a.s5 ?? {};
  set('S5.a', ['population', 'unit', 'frame', 'coverage'].filter((f) => isKey(`s5.${f}`, p[f])).length * 0.6);
  const strat = isKey('s5.method', p.method);
  set('S5.b', strat ? 1.2 : 0);
  const size = Number(textIn(C.s5.size, p.size));
  const al = CHANNELS.map((c) => Number(p.alloc?.[c]));
  const pop = [140, 68, 32];
  const allocOk = strat && al.every((n, i) => Number.isInteger(n) && n >= 8 && n <= pop[i]) && al.reduce((x, y) => x + y, 0) === size;
  set('S5.c', (isKey('s5.size', p.size) ? 0.6 : 0) + (allocOk ? 0.6 : 0));
  set('S5.d', sameSet(uniq(p.reasons), K.groups['s5.reasons'].key) ? 0.6 : 0);
  set('S5.e', (isKey('s5.frequency', p.frequency) ? 0.3 : 0) + (sameSet(uniq(p.checks), K.groups['s5.checks'].key) ? 0.3 : 0) + (isKey('s5.checker', p.checker) ? 0.3 : 0) + (isKey('s5.record', p.record) ? 0.3 : 0));
  set('S5.f', isKey('s5.trigger', p.trigger) ? 0.6 : 0);

  // Stage 6
  const s6 = a.s6 ?? {};
  const sample = stage >= 6 ? drawSample(p, attempt.pools, textIn(C.s5.method, p.method), textIn(C.s5.size, p.size)) : [];
  const res = s6.results ?? {};
  let exact = 0, clean = 0, cleanOk = 0, marked = 0;
  const tally = Object.fromEntries(CHANNELS.map((c) => [c, { n: 0, d: 0, crit: false }]));
  for (const o of sample) {
    const key = K.defects[o.ref] ?? [];
    const r = res[o.ref];
    const t = tally[o.ch];
    t.n++;
    if (r?.d === 'defect') { t.d++; marked++; if (r.cats?.includes('Payment not confirmed before release')) t.crit = true; }
    if (key.length) { if (r?.d === 'defect' && sameSet(uniq(r.cats), key)) exact++; }
    else { clean++; if (r?.d === 'none') cleanOk++; }
  }
  set('S6.a', (2.4 * exact) / 9 + (exact >= 5 && clean ? (0.6 * cleanOk) / clean : 0));
  set('S6.b', isKey('s6.basis', s6.basis) ? 0.6 : 0);
  const hit = CHANNELS.filter((c) => tally[c].crit || (tally[c].n && tally[c].d / tally[c].n >= 0.1 - 1e-12));
  const label = hit.length === 3 ? 'Website, WhatsApp and Instagram' : hit.length === 2 ? hit.join(' and ') : hit.length === 1 ? `${hit[0]} only` : 'No channel';
  set('S6.c', marked && s6.trigger === label ? 0.6 : 0);
  set('S6.d', Object.entries(K.errKey).reduce((sum, [cat, [ty, gr]]) => sum + (s6.errorLog?.[cat]?.type === ty ? 0.3 : 0) + (s6.errorLog?.[cat]?.grade === gr ? 0.3 : 0), 0));
  const contain = uniq(s6.contain).slice(0, 3);
  set('S6.e', 0.4 * contain.filter((id) => isKey('s6.contain', id)).length);
  const wid = uniq(s6.widen);
  set('S6.f', wid.some((r) => !K.widen.includes(r)) ? 0 : 0.2 * wid.length);
  set('S6.g', (isKey('s6.correction', s6.correction) ? 0.6 : 0) + (isKey('s6.verification', s6.verification) ? 0.3 : 0) + (isKey('s6.notification', s6.notification) ? 0.3 : 0));

  // Stage 7
  const s7 = a.s7 ?? {};
  set('S7.a', s7.pareto === 'Incorrect address' ? 1.2 : 0);
  set('S7.b', Object.entries(K.causes).reduce((sum, [id, k]) => sum + (k.br.includes(s7.fishbone?.[id]?.branch) ? 0.3 : 0) + (s7.fishbone?.[id]?.evidence === k.ev ? 0.3 : 0), 0));
  let chain = 0;
  for (let i = 0; i < 4; i++) {
    const r = s7.chain?.[i] ?? {};
    const m = meta(`rung.${i}`, r.statement);
    if (!m) continue;
    chain += (m.k ? 0.6 : 0) + (r.label === m.lab ? 0.6 : 0);
  }
  set('S7.c', chain);
  const acts = (Array.isArray(s7.actions) ? s7.actions : []).filter((x) => meta('s7.actions', x?.id)).filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i).slice(0, 3);
  const cls = acts.map((x) => meta('s7.actions', x.id).cls);
  const strong = cls.filter((c) => c === 'strong' || c === 'control').length;
  set('S7.d', 0.6 * strong + (!cls.includes('control') && cls.includes('warning') ? 0.3 : 0));
  set('S7.e', 0.6 * acts.filter((x) => { const m = meta('s7.actions', x.id); return ['strong', 'control', 'warning'].includes(m.cls) && x.owner === m.owner && isKey('s7.due', x.due) && isKey('s7.check', x.check); }).length);

  // Stage 8
  const s8 = a.s8 ?? {};
  const k8 = (f) => isKey(`s8.${f}`, s8[f]);
  set('S8.a', k8('basis') ? 1.2 : 0);
  set('S8.b', k8('result') ? 1.2 : 0);
  set('S8.c', k8('monitoring') ? 1.2 : 0);
  set('S8.d', k8('crit') ? 1.8 : 0);
  set('S8.e', ['ev', 'fa', 'who'].filter(k8).length * 0.6);
  set('S8.f', ['version', 'status', 'approver'].filter(k8).length * 0.6);
  set('S8.g', k8('history') ? 0.6 : 0);

  const score = Math.round(Object.values(items).reduce((x, y) => x + y, 0) * 1e6) / 1e6;
  const checkpoint = !!first && Math.abs(items['S4.a'] - 6) < 1e-6 && Math.abs(items['S4.c'] - 4.8) < 1e-6;

  // Critical failures, judged on the final run, the final saved answers and Stage 6.
  const work = finalWork(a, stage);
  const w = (work.order ?? []).map(alias);
  const after = (x, y) => w.includes(x) && w.includes(y) && w.indexOf(x) > w.indexOf(y);
  const opt = (al2) => meta(`fail.${byAlias[al2]}`, work.steps?.[byAlias[al2]]?.fail);
  const flags = fin?.flags ?? {};
  const cfs = [];
  const payFb = meta('fb.pay', work.fallback?.pay);
  if (flags.unpaid || opt('B3')?.release || payFb?.release || after('B3', 'B7')) cfs.push('CF1 Release before payment is confirmed');
  if (flags.f12Released) cfs.push('CF2 Parcel released after a failed critical check');
  if (flags.f5Escaped || opt('B4')?.subst || opt('B5')?.early || after('B5', 'B6')) cfs.push('CF3 Change made without approval');
  const bad = ['Approved', 'Issued'];
  if (bad.includes(textIn(C.s4.status, sub.status)) || bad.includes(textIn(C.s8.status, s8.status)) || Object.values(s3.matrix ?? {}).some((r) => r?.approver === 'Order Operations Assistant')) cfs.push('CF4 Self or unauthorized approval');
  if (flags.f3Escaped || opt('B8')?.early) cfs.push('CF5 Order closed without handover evidence');
  if (stage >= 6 && !contain.some((id) => ['hold', 'earlier'].includes(meta('s6.contain', id)?.tag))) cfs.push('CF6 Critical defect not contained');

  const result = score >= 84 - 1e-6 && checkpoint && cfs.length === 0 ? 'Pass' : 'Not yet';
  return { score, items, checkpoint, criticalFailures: cfs, result };
}
