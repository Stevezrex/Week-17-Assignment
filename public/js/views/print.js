import { h, table } from '../lib/dom.js';
import { C, part, textOf } from '../lib/util.js';
import { scopeList } from './builder.js';
import { changesBetween, problemRows } from './s4.js';

export const finalWork = () => part('s4').work ?? part('s2');
export const finalSheet = () => part('s4').sheet ?? part('s3');
const or = (v) => v ?? 'Not set';
const kv = (rows) => h('dl', { class: 'records' }, rows.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));

function head(title, id, version) {
  return h('header', { class: 'print-head' }, h('div', {}, h('h2', {}, title), h('p', {}, 'Hearthwell Home & Living Limited')),
    h('div', { class: 'mono' }, h('div', {}, id), h('div', {}, version)));
}

function documents() {
  const work = finalWork();
  const sheet = finalSheet();
  const s3 = part('s3');
  const s8 = part('s8');
  const block = (id) => C.blocks.find((b) => b.id === id);
  const line = (id) => C.lines.find((l) => l.id === id);
  const problems = problemRows();
  const changes = changesBetween();
  const actions = part('s7').actions ?? [];

  const lockup = h('img', { class: 'print-lockup', src: '/assets/img/logo-light.v1.svg', alt: 'Hearthwell Home & Living' });

  const docs = [
    h('section', { class: 'print-doc' }, head('Order to dispatch', 'HW-SOP-ORD-01', 'v1.0, issued 3 November 2026'), scopeList(),
      h('h3', {}, 'Procedure'),
      table({ stack: false, head: ['No.', 'Step', 'Role', 'Record', 'Pass criterion', 'Failure handling'], rows: (work.order ?? []).filter(block).map((id, i) => {
        const b = block(id);
        const st = work.steps?.[id] ?? {};
        return [String(i + 1), b.name, or(st.role), or(st.record), b.crit ? or(textOf(b.crit, st.crit)) : 'Not required', b.fail ? or(textOf(b.fail, st.fail)) : 'Not required'];
      }) }),
      h('h3', {}, 'Outage fallback'),
      kv(C.fallback.map((f) => [f.label, or(textOf(f.o, work.fallback?.[f.id]))])),
      h('h3', {}, 'Revision after January review'),
      kv([['Order closure, pass criterion', or(textOf(C.s8.crit, s8.crit))], ['New check, evidence', or(textOf(C.s8.ev, s8.ev))], ['New check, fail action', or(textOf(C.s8.fa, s8.fa))],
        ['New check, performed by', or(textOf(C.s8.who, s8.who))], ['Revision history', or(textOf(C.s8.history, s8.history))], ['Version', or(textOf(C.s8.version, s8.version))],
        ['Status', or(textOf(C.s8.status, s8.status))], ['Approver', or(textOf(C.s8.approver, s8.approver))]])),
    h('section', { class: 'print-doc' }, head('Dispatch sheet', 'HW-DS-03', 'v1.0'),
      h('div', { class: 'form-strip' }, ['Order reference', 'Date', 'Picker', 'Checker'].map((t) => h('span', { class: 'blank' }, t))),
      table({ stack: false, head: ['No.', 'Check', 'Evidence', 'Fail action', 'Pass or Fail'], rows: (sheet.order ?? []).filter(line).map((id, i) => {
        const l = line(id);
        const it = sheet.items?.[id] ?? {};
        return [String(i + 1), l.name, or(textOf(l.ev, it.ev)), or(textOf(l.fa, it.fa)), ''];
      }) })),
    h('section', { class: 'print-doc' }, head('Approval routes', 'HW-SOP-ORD-01', 'v1.0'),
      table({ stack: false, head: ['Case', 'Approver', 'Evidence', 'Alternate'], rows: C.s3.matrix.map((m) => { const r = s3.matrix?.[m.id] ?? {}; return [m.t, or(r.approver), or(r.evidence), or(r.alternate)]; }) }),
      h('h3', {}, 'Refund route'),
      kv([...C.s3.lanes.map((l) => [l.t, or(s3.lanes?.[l.id])]), ['Compensating check', or(textOf(C.s3.comp, s3.comp))]])),
    h('section', { class: 'print-doc' }, head('Test record', 'HW-SOP-ORD-01', 'v0.2'),
      kv([['Date', 'Monday 26 October 2026'], ['Tester', 'Ifeoma Danjuma']]),
      h('h3', {}, 'Problems'),
      problems.length ? table({ stack: false, head: ['Run', 'Point', 'Finding'], rows: problems }) : h('p', {}, 'None logged'),
      h('h3', {}, 'Changes'),
      changes.length ? h('ul', {}, changes.map((c) => h('li', {}, c))) : h('p', {}, 'None made')),
    h('section', { class: 'print-doc' }, head('Action register', 'November sample', ''),
      actions.length ? table({ stack: false, head: ['Action', 'Owner', 'Due', 'Check'], rows: actions.map((a) => [or(textOf(C.actions, a.id)), or(a.owner), or(textOf(C.dueDates, a.due)), or(textOf(C.checks, a.check))]) }) : h('p', {}, 'No actions recorded'))
  ];
  docs[0].prepend(lockup);
  return docs;
}

export function openPrint() {
  const close = () => { root.remove(); document.body.classList.remove('printing'); document.getElementById('print-view')?.focus(); };
  const root = h('div', { id: 'print-root', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Print view', onkeydown: (e) => { if (e.key === 'Escape') close(); } },
    h('div', { class: 'print-bar' },
      h('button', { type: 'button', class: 'btn btn-line', onclick: close }, 'Close'),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => window.print() }, 'Print')),
    h('div', { class: 'print-pages' }, documents()));
  document.body.append(root);
  document.body.classList.add('printing');
  root.querySelector('button').focus();
}
