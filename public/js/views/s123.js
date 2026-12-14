import { h, select, radios, checks, icon } from '../lib/dom.js';
import { C, part, put, same, bank, shuffled } from '../lib/util.js';
import { sopStudio, sheetBuilder } from './builder.js';
import { mail, tabs } from './common.js';

export function stage1({ locked, ui }) {
  const s = part('s1');
  const set = (k, v) => { put('s1', (o) => { o[k] = v; }); ui.render(); };
  const field = (k, label) => bank({ id: `s1-${k}`, label, list: C.s1[k], value: s[k], disabled: locked, cards: false, onChange: (v) => set(k, v) });
  const practiceOptions = shuffled('s1.practice', C.s1.practiceChoices);

  return [
    h('details', { class: 'fold', id: 's1-mail', open: ui.mailOpen ? true : null, ontoggle: (e) => { ui.mailOpen = e.target.open; } },
      h('summary', {}, icon('envelope', 28), h('span', {}, C.emails.brief.subject)),
      mail(C.emails.brief, { plain: true })),
    h('section', { class: 'card stack-v' },
      h('div', { class: 'card-head' }, icon('page', 36), h('h2', {}, 'Boundary sheet')),
      h('div', { class: 'grid-2' }, field('owner', 'Process owner'), field('end', 'End point')),
      field('trigger', 'Trigger'),
      checks({ id: 's1-out', legend: 'Out of scope', options: shuffled('s1.outScope', C.s1.outScope).map((o) => [o.id, o.t]), values: s.outScope, disabled: locked, grid: 'cats', onChange: (v) => set('outScope', v) })),
    h('section', { class: 'card stack-v' },
      h('div', { class: 'card-head' }, icon('books', 36), h('h2', {}, 'Authoritative source')),
      h('div', { class: 'grid-3' }, field('srcName', 'Customer name, phone and address'), field('srcPay', 'Payment status'), field('srcCode', 'Product code'))),
    h('section', { class: 'card stack-v' },
      h('div', { class: 'card-head' }, icon('memo', 36), h('h2', {}, 'Observed practices')),
      C.s1.practices.map((p) => h('div', { class: 'practice' },
        h('p', { id: `lbl-${p.id}` }, p.t),
        select({ id: `s1-${p.id}`, label: `Status: ${p.t}`, hideLabel: true, options: same(practiceOptions), value: s.practices?.[p.id], disabled: locked,
          onChange: (v) => { put('s1', (o) => { o.practices = { ...o.practices, [p.id]: v }; }); ui.render(); } }))))
  ];
}

export function stage2({ locked, ui }) {
  const set = (mutate, uiOnly) => { if (!uiOnly) put('s2', mutate); ui.render(); };
  ui.sop ??= {};
  return sopStudio({ prefix: 'w', work: part('s2'), set, ui: ui.sop, locked, version: 'v0.1', status: 'Draft' });
}

export function stage3({ locked, ui }) {
  ui.sheet ??= {};
  ui.tab ??= 'sheet';
  const s = part('s3');
  const set = (mutate, uiOnly) => { if (!uiOnly) put('s3', mutate); ui.render(); };
  const bar = tabs({ id: 's3', value: ui.tab, items: [['sheet', 'Dispatch sheet'], ['matrix', 'Approval matrix'], ['refund', 'Refund route']], onChange: (v) => { ui.tab = v; ui.render(); } });
  let body;
  if (ui.tab === 'sheet') body = sheetBuilder({ prefix: 'c', sheet: s, set, ui: ui.sheet, locked, version: 'v0.1', status: 'Draft' });
  else if (ui.tab === 'matrix') {
    body = C.s3.matrix.map((m) => {
      const r = s.matrix?.[m.id] ?? {};
      const pick = (k, label, list) => select({ id: `m-${m.id}-${k}`, label, options: same(k === 'approver' ? list : shuffled(`matrix.${k}`, list)), value: r[k], disabled: locked,
        onChange: (v) => set((o) => { o.matrix ??= {}; o.matrix[m.id] = { ...o.matrix[m.id], [k]: v }; }) });
      return h('section', { class: 'card stack-v' },
        h('div', { class: 'card-head' }, icon('scale', 36), h('h2', {}, m.t)),
        h('div', { class: 'grid-2' }, pick('approver', 'Approver', C.s3.approvers), pick('alternate', 'Alternate', C.s3.alternates)),
        pick('evidence', 'Evidence', C.s3.evidenceSets));
    });
  } else {
    body = [
      h('section', { class: 'card stack-v' },
        h('div', { class: 'card-head' }, icon('bank', 36), h('h2', {}, C.s3.matrix[2].t)),
        h('ol', { class: 'lanes' }, C.s3.lanes.map((l) => h('li', {}, select({ id: `lane-${l.id}`, label: l.t, options: same(C.roles), value: s.lanes?.[l.id], disabled: locked,
          onChange: (v) => set((o) => { o.lanes = { ...o.lanes, [l.id]: v }; }) }))))),
      h('section', { class: 'card' }, radios({ id: 's3-comp', legend: 'Compensating check', options: shuffled('s3.comp', C.s3.comp).map((o) => [o.id, o.t]), value: s.comp, disabled: locked, onChange: (v) => set((o) => { o.comp = v; }) }))
    ];
  }
  return [bar, h('div', { class: 'stack-v', role: 'tabpanel', id: 's3-panel', 'aria-labelledby': `s3-tab-${ui.tab}` }, body)];
}

