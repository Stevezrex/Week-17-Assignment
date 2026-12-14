import { h, select, checks, number, table, icon, badge, ask } from '../lib/dom.js';
import { C, part, put, same, bank, shuffled, money, textOf } from '../lib/util.js';
import { CHANNELS } from '../sample.js';
import { currentSample, inspected } from './progress.js';
import { tabs } from './common.js';

export function stage5({ locked, ui }) {
  const s = part('s5');
  const set = (k, v) => { put('s5', (o) => { o[k] = v; }); ui.render(); };
  const field = (k, label, order) => bank({ id: `s5-${k}`, label, list: C.s5[k], value: s[k], disabled: locked, order, onChange: (v) => set(k, v) });
  const many = (k, label) => checks({ id: `s5-${k}`, legend: label, options: shuffled(`s5.${k}`, C.s5[k]).map((o) => [o.id, o.t]), values: s[k], disabled: locked, grid: 'cats', onChange: (v) => set(k, v) });
  const total = CHANNELS.reduce((n, c) => n + (Number(s.alloc?.[c]) || 0), 0);
  const card = (name, title, ...body) => h('section', { class: 'card stack-v' }, h('div', { class: 'card-head' }, icon(name, 36), h('h2', {}, title)), body);

  return [
    card('cardbox', 'Records held for November',
      table({ head: ['List', 'Count', 'Note'], rows: C.frame.lists.map(([a, n, note]) => [a, String(n), note]) }),
      h('p', {}, C.frame.mix),
      table({ head: C.frame.weekly.head, rows: C.frame.weekly.rows, stack: false })),
    card('scale', 'Population and frame', field('population', 'Population and period'), field('unit', 'Unit'), field('frame', 'Frame'), field('coverage', 'Coverage')),
    card('bars', 'Method and size',
      h('div', { class: 'grid-2' }, field('method', 'Method'), field('size', 'Sample size', 'number')),
      h('fieldset', {}, h('legend', {}, 'Allocation'),
        h('div', { class: 'grid-3' }, CHANNELS.map((c) => number({ id: `s5-al-${c}`, label: c, value: s.alloc?.[c], disabled: locked, onChange: (v) => { put('s5', (o) => { o.alloc = { ...o.alloc, [c]: v }; }); ui.render(); } }))),
        h('p', { class: 'chip total' }, `Total ${total}`)),
      many('reasons', 'Reasons for sampling')),
    card('calendar', 'Routine',
      field('frequency', 'Frequency'), many('checks', 'Items checked'), field('checker', 'Checker'), field('record', 'Records kept'), field('trigger', 'Trigger for a wider check'))
  ];
}

const resultOf = (ref) => part('s6').results?.[ref];

function setResult(ui, ref, value) {
  put('s6', (o) => { o.results = { ...o.results }; if (value) o.results[ref] = value; else delete o.results[ref]; });
  ui.render();
}

function statusOf(ref) {
  const r = resultOf(ref);
  if (!inspected(r)) return ['Not inspected', ''];
  return r.d === 'none' ? ['No defect', 'ok'] : ['Defect', 'bad'];
}

const lines = (list) => h('ul', { class: 'plain' }, list.map((t) => h('li', {}, t)));
const cell = (source, value) => h('div', {}, h('span', { class: 'src' }, source), Array.isArray(value) ? lines(value) : h('span', {}, value));

function compare(o) {
  const rows = [
    ['Product and code', cell('Picking list', o.pick), cell('Item label read at the desk', o.label)],
    ['Quantity', cell('Quantity ordered', String(o.ordered)), cell('Count on the dispatch sheet', String(o.counted))],
    ['Delivery details', cell('Confirmation message', o.msg), cell('Waybill', o.way)],
    ['Payment status', cell('Order register', o.regPay), cell('Money records', o.evidence)],
    ['Handover evidence', cell('Waybill number', o.waybill), cell('Courier handover record', o.handover)],
    ['Dispatch time', cell('Payment', o.payAt), cell('Dispatch', o.dispatched)]
  ];
  return table({ head: ['Requirement', 'Record value', 'Evidence value'], rows });
}

function record(o, locked, ui) {
  const r = resultOf(o.ref) ?? {};
  return h('section', { class: 'card stack-v compare', id: 'record-panel', tabindex: '-1' },
    h('div', { class: 'card-head' }, icon('package', 40), h('div', {}, h('h2', { class: 'mono-title' }, o.ref),
      h('p', { class: 'small muted' }, `${o.ch}, ${o.name}, ${money(o.total)}`)), badge(...statusOf(o.ref))),
    compare(o),
    h('div', { class: 'result-row' },
      select({ id: 'res', label: 'Result', options: [['none', 'No defect'], ['defect', 'Defect found']], value: r.d, disabled: locked,
        onChange: (v) => setResult(ui, o.ref, v ? { d: v, cats: v === 'defect' ? r.cats ?? [] : [] } : null) }),
      r.d === 'defect' ? checks({ id: 'cats', legend: 'Defect categories', options: same(C.categories), values: r.cats, disabled: locked, grid: 'cats', onChange: (v) => setResult(ui, o.ref, { d: 'defect', cats: v }) }) : null));
}

function inspectTab(rows, locked, ui) {
  const q = (ui.q ?? '').toLowerCase();
  const shown = rows.filter((o) => (!ui.ch || o.ch === ui.ch) && (!ui.st || statusOf(o.ref)[0] === ui.st) && (!q || `${o.ref} ${o.name}`.toLowerCase().includes(q)));
  if (!rows.some((o) => o.ref === ui.sel)) ui.sel = rows[0]?.ref;
  const sel = rows.find((o) => o.ref === ui.sel);
  const at = rows.indexOf(sel);
  const open = (ref, focus) => { ui.sel = ref; ui.render(); if (focus && matchMedia('(max-width:1100px)').matches) document.getElementById('record-panel')?.scrollIntoView({ block: 'start' }); };
  const done = rows.filter((o) => inspected(resultOf(o.ref))).length;
  const isLocked = locked || !!part('s6').closed;
  return [
    h('div', { class: 'inspect' },
      h('section', { class: 'card' },
        h('div', { class: 'list-tools' },
          h('div', { class: 'field' }, h('label', { class: 'sr', for: 'q' }, 'Search reference or name'),
            h('input', { id: 'q', type: 'search', value: ui.q ?? '', placeholder: 'Search', autocomplete: 'off', oninput: (e) => { ui.q = e.target.value; ui.render(); } })),
          select({ id: 'f-ch', label: 'Channel', hideLabel: true, placeholder: 'All channels', options: same(CHANNELS), value: ui.ch, onChange: (v) => { ui.ch = v; ui.render(); } }),
          select({ id: 'f-st', label: 'Status', hideLabel: true, placeholder: 'All statuses', options: same(['Not inspected', 'No defect', 'Defect']), value: ui.st, onChange: (v) => { ui.st = v; ui.render(); } })),
        h('ul', { class: 'orders', id: 'order-list', 'data-scroll': true }, shown.map((o) => h('li', {}, h('button', { type: 'button', id: `o-${o.ref}`, 'aria-current': o.ref === ui.sel ? 'true' : null, onclick: () => open(o.ref, true) },
          h('span', { class: 'ref-no' }, o.ref), h('span', { class: 'muted' }, `${o.ch}, ${o.name}`), badge(...statusOf(o.ref)))))),
        shown.length ? null : h('p', { class: 'empty' }, 'No matching records')),
      sel ? h('div', { class: 'stack-v' }, record(sel, isLocked, ui),
        h('div', { class: 'row between' },
          h('button', { type: 'button', id: 'prev', class: 'btn btn-line btn-small', disabled: at <= 0, onclick: () => open(rows[at - 1].ref) }, 'Previous record'),
          h('button', { type: 'button', id: 'next', class: 'btn btn-line btn-small', disabled: at >= rows.length - 1, onclick: () => open(rows[at + 1].ref) }, 'Next record'))) : null)
  ];
}

export function tallyRows(rows) {
  const per = (test) => { const by = CHANNELS.map((c) => rows.filter((o) => o.ch === c && test(resultOf(o.ref))).length); return [...by, by.reduce((a, b) => a + b, 0)].map(String); };
  return [
    ['Records sampled', ...per(() => true)],
    ['Records inspected', ...per(inspected)],
    ['Orders with a defect', ...per((r) => r?.d === 'defect' && inspected(r))],
    ...C.categories.map((cat) => [cat, ...per((r) => r?.d === 'defect' && r.cats?.includes(cat))])
  ];
}

function sheetTab(rows) {
  return h('section', { class: 'card stack-v' },
    h('div', { class: 'card-head' }, icon('clipboard', 36), h('h2', {}, 'Check sheet, November')),
    table({ head: ['Count', ...CHANNELS, 'Total'], rows: tallyRows(rows), stack: false }));
}

function responseTab(locked, ui) {
  const s = part('s6');
  const set = (k, v) => { put('s6', (o) => { o[k] = v; }); ui.render(); };
  const field = (k, label) => bank({ id: `s6-${k}`, label, list: C.s6[k], value: s[k], disabled: locked, onChange: (v) => set(k, v) });
  const log = (cat, k, v) => { put('s6', (o) => { o.errorLog = { ...o.errorLog, [cat]: { ...o.errorLog?.[cat], [k]: v } }; }); ui.render(); };
  const card = (name, title, ...body) => h('section', { class: 'card stack-v' }, h('div', { class: 'card-head' }, icon(name, 36), h('h2', {}, title)), body);
  const w = C.widen;
  const wide = new Set(s.widen ?? []);

  return [
    card('bars', 'Result', field('basis', 'Result basis'),
      select({ id: 's6-trigger', label: 'Channels meeting the wider check trigger', options: same(C.s6.trigger), value: s.trigger, disabled: locked, onChange: (v) => set('trigger', v) })),
    card('memo', 'Error log',
      table({ head: ['Category', 'Error type', 'Grade'], rows: C.categories.map((cat, i) => [
        cat,
        select({ id: `el-t-${i}`, label: `Error type, ${cat}`, hideLabel: true, options: same(C.s6.errType), value: s.errorLog?.[cat]?.type, disabled: locked, onChange: (v) => log(cat, 'type', v) }),
        select({ id: `el-g-${i}`, label: `Grade, ${cat}`, hideLabel: true, options: same(C.s6.errGrade), value: s.errorLog?.[cat]?.grade, disabled: locked, onChange: (v) => log(cat, 'grade', v) })
      ]) })),
    card('stop', 'Containment',
      h('div', { class: 'alert' }, icon('warning', 44), h('div', {},
        h('h3', {}, 'Critical defect: HW-2611-0188'),
        h('p', {}, 'WhatsApp order, ₦38,500, HW-KIT-POT6-SS. Dispatched on a payment screenshot. The bank app shows no credit. The parcel is with a Metroline rider.'))),
      checks({ id: 's6-contain', legend: 'Containment actions, up to 3', options: shuffled('s6.contain', C.s6.contain).map((o) => [o.id, o.t]), values: s.contain, max: 3, disabled: locked, onChange: (v) => set('contain', v) })),
    card('magnifier', 'Earlier releases, 9 to 13 November',
      h('fieldset', {}, h('legend', {}, 'Orders released without confirmed payment'),
        table({ head: ['Select', 'Order', 'Channel', 'Released', 'Total'], rows: w.orders.map(([ref, ch, at, total], i) => [
          h('input', { type: 'checkbox', class: 'tickbox', id: `w-${i}`, 'aria-label': ref, checked: wide.has(ref), disabled: locked,
            onchange: (e) => { const n = new Set(wide); if (e.target.checked) n.add(ref); else n.delete(ref); set('widen', [...n]); } }),
          h('span', { class: 'mono' }, ref), ch, at, h('span', { class: 'mono' }, money(total))]) })),
      h('h3', {}, 'Bank app, credits'),
      table({ head: ['Date and time', 'Credit', 'Narration'], rows: w.bank.map(([at, n, nar]) => [at, money(n), nar]), mono: true }),
      h('h3', {}, 'Checkout report'),
      table({ head: ['Reference', 'Total', 'Status'], rows: w.checkout.map(([ref, n, st]) => [ref, money(n), st]), mono: true })),
    card('tools', 'Correction', field('correction', 'Correction'), field('verification', 'Verification'), field('notification', 'Customer notification'))
  ];
}

export async function closeInspection(ui) {
  const rows = currentSample();
  const ok = await ask({ title: 'Close inspection', body: [`${rows.length} records inspected. Results are locked once the inspection is closed.`], actions: [[false, 'Back'], [true, 'Close inspection', 'btn-primary']] });
  if (!ok) return;
  put('s6', (o) => { o.closed = true; });
  ui.tab = 'response';
  ui.render();
  window.scrollTo(0, 0);
}

export function stage6({ locked, ui }) {
  const rows = currentSample();
  const closed = !!part('s6').closed;
  ui.tab ??= closed && !locked ? 'response' : 'inspect';
  const plan = part('s5');
  const bar = tabs({ id: 's6', value: ui.tab, items: [['inspect', 'Inspection'], ['sheet', 'Check sheet'], ['response', 'Error response', !closed]], onChange: (v) => { ui.tab = v; ui.render(); } });
  const body = ui.tab === 'sheet' ? sheetTab(rows) : ui.tab === 'response' ? responseTab(locked, ui) : inspectTab(rows, locked, ui);
  return [
    h('div', { class: 'row' }, h('span', { class: 'chip' }, `Sample of ${rows.length}`), h('span', { class: 'chip' }, textOf(C.s5.method, plan.method) ?? 'Method not set'),
      CHANNELS.map((c) => h('span', { class: 'chip' }, `${c} ${rows.filter((o) => o.ch === c).length}`))),
    bar,
    h('div', { class: 'stack-v', role: 'tabpanel', id: 's6-panel', 'aria-labelledby': `s6-tab-${ui.tab}` }, body)
  ];
}
