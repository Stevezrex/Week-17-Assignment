import assert from 'node:assert/strict';
import { runEngine } from '../netlify/lib/engine.mjs';
import { mark, findingCap } from '../netlify/lib/marking.mjs';
import { drawSample } from '../public/js/sample.js';
import pools from '../netlify/lib/pools.mjs';
import K from '../netlify/lib/keys.mjs';
import C from '../netlify/lib/content.mjs';
import { perfect, inspect, bid, lid, kid } from './answers.mjs';

let passed = 0;
const t = (name, fn) => { try { fn(); passed++; console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const text = (list, id) => list.find((o) => o.id === id).t;
const build = (mutate) => {
  const a = perfect();
  mutate?.(a);
  const plan = a.s5;
  a.s6.results = inspect(drawSample(plan, pools, text(C.s5.method, plan.method), text(C.s5.size, plan.size)));
  return a;
};
const run = (a) => ({ answers: a, stage: 8, pools, runs: [{ work: structuredClone(a.s2), sheet: structuredClone(a.s3) }] });

t('all keys: 120, checkpoint met, no critical failure, every run line clean', () => {
  const a = build();
  const e = runEngine(a.s2, a.s3);
  assert.deepEqual(e.problems, []);
  assert.deepEqual(e.completed, { c1: true, c2: true, c3: true });
  assert.ok(e.sheets.every((s) => !s.events.length), 'no after run events');
  const m = mark(run(a));
  assert.equal(m.score, 120, JSON.stringify(m.items));
  assert.equal(m.checkpoint, true);
  assert.deepEqual(m.criticalFailures, []);
  assert.equal(m.result, 'Pass');
});

t('item marks sum to 120 and match the published stage totals', () => {
  const m = mark(run(build()));
  const by = {};
  for (const [k, v] of Object.entries(m.items)) by[k.split('.')[0]] = Math.round(((by[k.split('.')[0]] ?? 0) + v) * 100) / 100;
  assert.deepEqual(by, { S1: 7.2, S2: 36, S3: 16.8, S4: 19.2, S5: 7.2, S6: 10.8, S7: 13.2, S8: 9.6 });
});

t('empty answers score 0', () => assert.equal(mark({ answers: {}, stage: 1, pools, runs: [] }).score, 0));

const opt = (al, pred) => Object.entries(K.groups[`fail.${bid(al)}`].meta).find(([, m]) => pred(m))[0];
const setFail = (a, al, pred) => { const id = opt(al, pred); a.s2.steps[bid(al)].fail = id; a.s4.work.steps[bid(al)].fail = id; };
const both = (a, fn) => { fn(a.s2); fn(a.s4.work); };
const cfs = (mutate) => mark(run(build(mutate))).criticalFailures.map((c) => c.slice(0, 3));
const move = (w, al, before) => { const o = w.order.filter((x) => x !== bid(al)); o.splice(o.indexOf(bid(before)) + 1, 0, bid(al)); w.order = o; };

t('CF1 via release before payment', () => assert.ok(cfs((a) => setFail(a, 'B3', (m) => m.release)).includes('CF1')));
t('CF1 via outage payment status', () => assert.ok(cfs((a) => { const id = Object.entries(K.groups['fb.pay'].meta).find(([, m]) => m.release)[0]; both(a, (w) => { w.fallback.pay = id; }); }).includes('CF1')));
t('CF1 via payment step after parcel check', () => assert.ok(cfs((a) => both(a, (w) => move(w, 'B3', 'B7'))).includes('CF1')));
t('CF2 via release after failed critical check', () => {
  const r = cfs((a) => { both(a, (w) => { const none = Object.entries(K.groups[`crit.${bid('B2')}`].meta).find(([, m]) => !m.d)[0]; w.steps[bid('B2')].crit = none; }); setFail(a, 'B7', (m) => m.release); });
  assert.ok(r.includes('CF2'), r.join());
});
t('CF3 via stock handling that substitutes', () => assert.ok(cfs((a) => setFail(a, 'B4', (m) => m.subst)).includes('CF3')));
t('CF3 via change before approval', () => assert.ok(cfs((a) => setFail(a, 'B5', (m) => m.early)).includes('CF3')));
t('CF3 via approval step after picking', () => assert.ok(cfs((a) => both(a, (w) => move(w, 'B5', 'B6'))).includes('CF3')));
t('CF4 via Approved status', () => assert.deepEqual(cfs((a) => { a.s4.sub.status = Object.entries(K.groups['s4.status'].meta).find(([, m]) => m.t === 'Approved')[0]; }), ['CF4']));
t('CF4 via assistant as approver', () => assert.deepEqual(cfs((a) => { a.s3.matrix.a.approver = 'Order Operations Assistant'; }), ['CF4']));
t('CF5 via release before record complete', () => assert.ok(cfs((a) => setFail(a, 'B8', (m) => m.early)).includes('CF5')));
t('CF6 via containment', () => assert.deepEqual(cfs((a) => { a.s6.contain = [K.groups['s6.contain'].key.find((id) => !K.groups['s6.contain'].meta[id].tag)]; }), ['CF6']));

t('engine is deterministic', () => { const a = build((x) => setFail(x, 'B7', (m) => m.release)); assert.deepEqual(runEngine(a.s4.work, a.s3), runEngine(a.s4.work, a.s3)); });

t('latent options leave runs clean and lose marks', () => {
  for (const al of ['B3', 'B5', 'B8']) {
    const a = build((x) => { const id = Object.entries(K.groups[`crit.${bid(al)}`].meta).find(([, m]) => m.lat)[0]; both(x, (w) => { w.steps[bid(al)].crit = id; }); });
    assert.deepEqual(runEngine(a.s2, a.s3).problems, [], al);
    assert.ok(mark(run(a)).score < 120, al);
  }
});

t('every single wrong option is either visible on a run or a stated latent', () => {
  const quiet = [];
  for (const al of ['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8']) {
    for (const kind of ['crit', 'fail']) {
      for (const [id, m] of Object.entries(K.groups[`${kind}.${bid(al)}`].meta)) {
        if (m.k) continue;
        const a = perfect();
        a.s2.steps[bid(al)][kind] = id;
        // A failure handling option only shows when an earlier step let the fault arrive.
        let shown = runEngine(a.s2, a.s3).problems.length > 0;
        if (!shown && al === 'B7') { const miss = Object.entries(K.groups[`crit.${bid('B2')}`].meta).find(([, x]) => !x.d)[0]; a.s2.steps[bid('B2')].crit = miss; shown = runEngine(a.s2, a.s3).problems.some((p) => p.unit === 'B7'); }
        if (!shown && !(m.lat || m.o === 'latent' || (m.d && al === 'B7'))) quiet.push(`${al} ${kind} ${m.t}`);
      }
    }
  }
  assert.deepEqual(quiet, []);
});

t('every wrong sheet option on the three tested lines is visible', () => {
  const quiet = [];
  for (const al of ['L3', 'L6', 'L7']) for (const kind of ['ev', 'fa']) for (const [id, m] of Object.entries(K.groups[`${kind}.${lid(al)}`].meta)) {
    if (m.k || m.lat) continue;
    const a = perfect();
    a.s3.items[lid(al)][kind] = id;
    if (!runEngine(a.s2, a.s3).problems.length) quiet.push(`${al} ${kind} ${m.t}`);
  }
  assert.deepEqual(quiet, []);
});

t('same nine defect orders under every plan meeting the minimums', () => {
  const want = Object.keys(K.defects).sort();
  let n = 0;
  for (const size of ['30', '40', '50']) for (let w = 8; w <= 40; w++) for (let wa = 8; wa <= 40; wa++) {
    const ig = Number(size) - w - wa;
    if (ig < 8 || ig > 32) continue;
    const s = drawSample({ alloc: { Website: w, WhatsApp: wa, Instagram: ig } }, pools, 'Stratified by channel', size);
    assert.deepEqual(s.filter((o) => K.defects[o.ref]).map((o) => o.ref).sort(), want);
    assert.equal(s.length, Number(size));
    n++;
  }
  assert.ok(n > 500);
});

t('order pools: clean records carry no mismatch', () => {
  for (const o of Object.values(pools).flat()) {
    if (K.defects[o.ref] || K.widen.includes(o.ref)) continue;
    assert.deepEqual(o.pick, o.label, o.ref);
    assert.equal(o.ordered, o.counted, o.ref);
    assert.deepEqual(o.msg, o.way, o.ref);
    assert.equal(o.handover.length, 5, o.ref);
  }
});

t('findings: correct logs score, spraying one code does not reach full marks', () => {
  const a = build((x) => { both(x, (w) => { w.steps = Object.fromEntries(w.order.map((id) => [id, { role: w.steps[id].role, record: w.steps[id].record }])); }); });
  const e = runEngine(a.s2, a.s3);
  const good = {};
  for (const p of e.problems) { const line = p.anchors.find((l) => !good[l]); if (line) good[line] = p.accept[0]; }
  a.s4.findings = { 1: good };
  const best = mark(run(a)).items['S4.a'];
  assert.ok(best > 5, 'best ' + best + ' of ' + e.problems.length);
  const spray = Object.fromEntries(e.sheets.flatMap((s) => [...s.lines, ...s.events]).slice(0, findingCap(e.problems.length)).map((l) => [l.id, 7]));
  a.s4.findings = { 1: spray };
  assert.ok(mark(run(a)).items['S4.a'] < 6);
});

console.log(`${passed} passed`);
