import { h, s, select, radios, checks, table, icon, docHead } from '../lib/dom.js';
import { C, part, put, same, bank, shuffled, textOf } from '../lib/util.js';
import { currentSample, inspected } from './progress.js';
import { scopeList, ownerText } from './builder.js';
import { finalWork, openPrint } from './print.js';
import { tabs } from './common.js';

const card = (name, title, ...body) => h('section', { class: 'card stack-v' }, h('div', { class: 'card-head' }, icon(name, 36), h('h2', {}, title)), body);

export function defectCounts() {
  const rows = currentSample();
  return C.categories.map((cat) => [cat, rows.filter((o) => { const r = part('s6').results?.[o.ref]; return inspected(r) && r.d === 'defect' && r.cats.includes(cat); }).length]);
}

function wrap(text, max = 14) {
  const out = [''];
  for (const w of text.split(' ')) {
    if (out.at(-1) && (out.at(-1) + ' ' + w).length > max) out.push(w);
    else out[out.length - 1] = (out.at(-1) + ' ' + w).trim();
  }
  return out;
}

function pareto() {
  const data = defectCounts().filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (!data.length) return h('p', { class: 'empty' }, 'No defects recorded');
  const total = data.reduce((n, [, v]) => n + v, 0);
  const W = 680, H = 380, L = 44, R = 48, T = 48, B = 76;
  const pw = W - L - R, ph = H - T - B;
  const top = Math.max(data[0][1], 4);
  const step = Math.ceil(top / 4);
  const max = step * 4;
  const slot = pw / data.length, bw = Math.min(64, slot * 0.62);
  const x = (i) => L + slot * i + slot / 2;
  let run = 0;
  const cum = data.map(([, n], i) => { run += n; return [x(i), T + ph - (ph * run) / total, Math.round((100 * run) / total)]; });
  const label = data.map(([c, n]) => `${c} ${n}`).join(', ');
  const wide = s('svg', { class: 'chart chart-wide', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Pareto chart of defects by category: ${label}` },
    [0, 1, 2, 3, 4].map((i) => { const y = T + ph - (ph * i) / 4; return [
      s('line', { class: 'gridline', x1: L, x2: W - R, y1: y, y2: y }),
      s('text', { class: 'num', x: L - 8, y: y + 4, 'text-anchor': 'end' }, step * i),
      s('text', { class: 'num', x: W - R + 8, y: y + 4 }, `${i * 25}%`)]; }),
    data.map(([c, n], i) => { const bh = (ph * n) / max; return [
      s('rect', { class: 'bar', x: x(i) - bw / 2, y: T + ph - bh, width: bw, height: bh, rx: 3 }),
      s('text', { class: 'num on-bar', x: x(i), y: T + ph - 7, 'text-anchor': 'middle' }, n),
      wrap(c).map((t, k) => s('text', { x: x(i), y: T + ph + 18 + k * 14, 'text-anchor': 'middle' }, t))]; }),
    s('path', { class: 'cum', d: 'M' + cum.map(([a, b]) => `${a} ${b}`).join('L') }),
    cum.map(([a, b, p]) => [s('circle', { class: 'pt', cx: a, cy: b, r: 4 }), s('text', { class: 'num pct', x: a - 6, y: b - 9, 'text-anchor': 'end' }, `${p}%`)]),
    s('line', { class: 'axis', x1: L, x2: W - R, y1: T + ph, y2: T + ph }),
    s('text', { x: 4, y: 14 }, 'Defects'),
    s('text', { x: W - 4, y: 14, 'text-anchor': 'end' }, 'Cumulative'));
  const row = 50, NW = 340;
  const narrow = s('svg', { class: 'chart chart-narrow', viewBox: `0 0 ${NW} ${data.length * row + 28}`, role: 'img', 'aria-label': `Pareto chart of defects by category: ${label}` },
    s('text', { x: 10, y: 18 }, 'Defects'),
    s('text', { x: NW - 10, y: 18, 'text-anchor': 'end' }, 'Cumulative'),
    data.map(([c, n], i) => { const y = 28 + i * row, w = (236 * n) / data[0][1]; return [
      s('text', { x: 10, y: y + 14 }, c),
      s('rect', { class: 'bar', x: 10, y: y + 22, width: w, height: 18, rx: 3 }),
      s('text', { class: 'num', x: 16 + w, y: y + 36 }, n),
      s('text', { class: 'num', x: NW - 10, y: y + 36, 'text-anchor': 'end' }, `${cum[i][2]}%`)]; }));
  return h('div', {}, wide, narrow);
}

function caseFile() {
  const f = C.caseFile;
  const line = (a, b) => h('div', { class: 'line' }, h('b', {}, a), h('span', { class: 'hand' }, b));
  const tick = (t) => h('div', { class: 'tick' }, h('i', { 'aria-label': 'Ticked', role: 'img' }, '✓'), t);
  return [
    card('magnifier', f.desk.title,
      h('img', { class: 'desk-scene', src: '/assets/img/desk.v1.svg', alt: 'Dispatch desk with a scale and a pad of forms, and a stationery cupboard' }),
      f.desk.lines.map((t) => h('p', {}, t))),
    card('clipboard', 'Dispatch sheets on file, address orders',
      h('div', { class: 'forms' }, f.sheets.map((o) => h('article', { class: 'paper-form', 'aria-label': `Dispatch form ${o.ref}` },
        h('header', {}, h('span', {}, 'Dispatch form'), h('span', {}, 'HW-DF-2')),
        line('Order reference', o.ref), line('Date', o.date), line('Checker name', o.checker), line('Item code', o.code), line('Count', String(o.count)),
        tick('Details checked'), tick('Packed'), tick('Handed to rider'),
        line('Signature', o.checker.split(' ')[0]))))),
    card('memo', f.release.title, h('dl', { class: 'records' }, f.release.rows.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))),
    card('books', f.attendance.title, table({ head: ['Name', 'Signed'], rows: f.attendance.names.map((n) => [n, h('span', { class: 'signature' }, n.split(' ')[0])]), stack: false })),
    card('calendar', f.times.title, table({ head: f.times.head, rows: f.times.rows, mono: true, stack: false })),
    card('label', f.register.title, h('p', { class: 'muted' }, f.register.note), table({ head: f.register.head, rows: f.register.rows }))
  ];
}

function fishbone(locked, ui) {
  const data = part('s7').fishbone ?? {};
  const set = (id, k, v) => { put('s7', (o) => { o.fishbone = { ...o.fishbone, [id]: { ...o.fishbone?.[id], [k]: v } }; }); ui.render(); };
  const causes = shuffled('s7.causes', C.causes);
  const bone = (b) => h('div', { class: 'bone' }, h('h3', {}, b), h('ul', {}, causes.filter((c) => data[c.id]?.branch === b).map((c) => h('li', {}, c.t))));
  return [
    card('bars', 'Candidate causes', causes.map((c) => h('div', { class: 'cause' },
      h('p', {}, c.t),
      select({ id: `br-${c.id}`, label: 'Branch', options: same(C.branches), value: data[c.id]?.branch, disabled: locked, onChange: (v) => set(c.id, 'branch', v) }),
      select({ id: `ev-${c.id}`, label: 'Evidence', options: same(C.evidenceStatus), value: data[c.id]?.evidence, disabled: locked, onChange: (v) => set(c.id, 'evidence', v) })))),
    card('tools', 'Fishbone', h('div', { class: 'bones' }, C.branches.slice(0, 3).map(bone), h('div', { class: 'spine' }, h('span', {}, part('s7').pareto ?? 'Category not set')), C.branches.slice(3).map(bone)))
  ];
}

function chain(locked, ui) {
  const rows = part('s7').chain ?? [];
  const set = (i, k, v) => {
    put('s7', (o) => { const next = [0, 1, 2, 3].map((n) => ({ ...o.chain?.[n] })); next[i][k] = v; o.chain = next; });
    ui.render();
  };
  return card('magnifier', 'Cause chain', h('ol', { class: 'rungs' }, C.rungs.map((list, i) => h('li', { class: 'stack-v' },
    h('span', { class: 'knot', 'aria-hidden': 'true' }, i + 1),
    radios({ id: `rung-${i}`, legend: `Level ${i + 1}`, options: shuffled(`rung.${i}`, list).map((o) => [o.id, o.t]), value: rows[i]?.statement, disabled: locked, onChange: (v) => set(i, 'statement', v) }),
    select({ id: `rl-${i}`, label: `Label, level ${i + 1}`, options: same(C.labels), value: rows[i]?.label, disabled: locked, onChange: (v) => set(i, 'label', v) })))));
}

function actions(locked, ui) {
  const list = part('s7').actions ?? [];
  const setList = (next) => { put('s7', (o) => { o.actions = next; }); ui.render(); };
  const set = (id, k, v) => setList(list.map((x) => (x.id === id ? { ...x, [k]: v } : x)));
  return [
    card('memo', 'Actions', checks({ id: 'acts', legend: 'Action register entries, up to 3', options: shuffled('s7.actions', C.actions).map((o) => [o.id, o.t]), values: list.map((x) => x.id), max: 3, disabled: locked,
      onChange: (ids) => setList([...list.filter((x) => ids.includes(x.id)), ...ids.filter((id) => !list.some((x) => x.id === id)).map((id) => ({ id }))]) })),
    list.map((x, i) => card('calendar', `Action ${i + 1}`,
      h('p', {}, textOf(C.actions, x.id)),
      h('div', { class: 'grid-2' },
        select({ id: `own-${x.id}`, label: 'Owner', options: same(C.owners), value: x.owner, disabled: locked, onChange: (v) => set(x.id, 'owner', v) }),
        bank({ id: `due-${x.id}`, label: 'Due date', list: C.dueDates, value: x.due, disabled: locked, order: 'date', cards: false, onChange: (v) => set(x.id, 'due', v) })),
      radios({ id: `chk-${x.id}`, legend: 'Check', options: shuffled('s7.check', C.checks).map((o) => [o.id, o.t]), value: x.check, disabled: locked, onChange: (v) => set(x.id, 'check', v) })))
  ];
}

export function stage7({ locked, ui }) {
  ui.tab ??= 'pareto';
  const bar = tabs({ id: 's7', value: ui.tab, items: [['pareto', 'Pareto'], ['file', 'Case file'], ['bones', 'Fishbone'], ['chain', 'Cause chain'], ['actions', 'Action register']], onChange: (v) => { ui.tab = v; ui.render(); } });
  const body = ui.tab === 'pareto'
    ? card('bars', 'Defects by category, November sample', pareto(),
      table({ head: ['Category', 'Defects'], rows: defectCounts().map(([c, n]) => [c, String(n)]), stack: false }),
      select({ id: 's7-pareto', label: 'Category to investigate first', options: same(C.categories), value: part('s7').pareto, disabled: locked, onChange: (v) => { put('s7', (o) => { o.pareto = v; }); ui.render(); } }))
    : ui.tab === 'file' ? caseFile() : ui.tab === 'bones' ? fishbone(locked, ui) : ui.tab === 'chain' ? chain(locked, ui) : actions(locked, ui);
  return [bar, h('div', { class: 'stack-v', role: 'tabpanel', id: 's7-panel', 'aria-labelledby': `s7-tab-${ui.tab}` }, body)];
}

export function sampleSize() {
  return currentSample().length;
}

function issuedCopy() {
  const w = finalWork();
  return h('details', { class: 'fold', id: 's8-v1' },
    h('summary', {}, icon('page', 28), h('span', {}, 'SOP v1.0 as issued'), h('span', { class: 'stamp small-stamp' }, 'Issued')),
    h('div', { class: 'doc-body' },
      scopeList(),
      table({ head: ['No.', 'Step', 'Role', 'Record', 'Pass criterion'], rows: (w.order ?? []).map((id, i) => {
        const b = C.blocks.find((x) => x.id === id);
        const st = w.steps?.[id] ?? {};
        return [String(i + 1), b?.name, st.role ?? 'Not set', st.record ?? 'Not set', b?.crit ? textOf(b.crit, st.crit) ?? 'Not set' : ''];
      }) })));
}

export function stage8({ locked, ui }) {
  const v = part('s8');
  const set = (k, val) => { put('s8', (o) => { o[k] = val; }); ui.render(); };
  const field = (k, label, order, cards) => bank({ id: `s8-${k}`, label, list: C.s8[k], value: v[k], disabled: locked, order, cards, onChange: (x) => set(k, x) });
  const figure = (n, label) => h('div', { class: 'figure' }, h('b', {}, n), h('span', {}, label));
  return [
    card('trend', 'January result',
      h('div', { class: 'result-card' },
        figure(sampleSize(), 'Orders sampled, closed in January'),
        figure(2, 'Orders with a defect'),
        figure(1, 'Late dispatch'),
        figure(1, 'Wrong quantity'),
        figure(0, 'Incorrect address'),
        figure(0, 'Missing handover evidence'),
        figure(0, 'Wrong product'),
        figure(0, 'Payment not confirmed before release'))),
    card('scale', 'Decisions', field('basis', 'Comparison basis'), field('result', 'Result'), field('monitoring', 'Monitoring')),
    issuedCopy(),
    h('article', { class: 'doc' },
      docHead({ title: 'Order to dispatch, revision', id: 'HW-SOP-ORD-01', version: textOf(C.s8.version, v.version) ?? 'Not set', status: textOf(C.s8.status, v.status), owner: ownerText() }),
      h('div', { class: 'doc-body' },
        h('section', { class: 'stack-v' }, h('h3', {}, 'Close the order'), field('crit', 'Pass criterion')),
        h('section', { class: 'stack-v' }, h('h3', {}, 'New check at order closure'), field('ev', 'Evidence'), field('fa', 'Fail action'), field('who', 'Performed by', 'shuffle', false)),
        h('section', { class: 'stack-v' }, h('h3', {}, 'Revision record'), field('history', 'Revision history entry'),
          h('div', { class: 'grid-3' }, field('version', 'Version', 'number', false), field('status', 'Status', 'shuffle', false), field('approver', 'Approver', 'shuffle', false))))),
    h('div', { class: 'row' }, h('button', { type: 'button', id: 'print-view', class: 'btn btn-line', onclick: openPrint }, 'Print view'))
  ];
}
