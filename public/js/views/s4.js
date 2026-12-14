import { h, select, badge, icon, docHead, ask } from '../lib/dom.js';
import { C, part, put, bank } from '../lib/util.js';
import { state, testRun } from '../lib/store.js';
import { sopStudio, sheetBuilder } from './builder.js';
import { tabs } from './common.js';

export const FINDINGS = [
  'Current form or record could not be found',
  'Step could not be done with the access or authority given',
  'Criterion allowed different decisions',
  'Missing information had no route',
  'Records could not be completed or found',
  'Approval came after the action',
  'Private knowledge needed'
];
const RUN_NAMES = ['Run 1', 'Retest 1', 'Retest 2'];
const logged = () => Object.entries(part('s4').findings?.['1'] ?? {}).filter(([, v]) => v);

function findingSelect(line, locked, ui) {
  const value = part('s4').findings?.['1']?.[line.id];
  const full = !value && logged().length >= state.attempt.cap;
  return select({
    id: `f-${line.id.replace('.', '-')}`, label: 'Finding', placeholder: 'No finding', disabled: locked || full,
    options: FINDINGS.map((t, i) => [String(i + 1), t]), value: value ? String(value) : null,
    onChange: (v) => {
      put('s4', (o) => {
        o.findings ??= {};
        const m = { ...o.findings['1'] };
        if (v) m[line.id] = Number(v); else delete m[line.id];
        o.findings['1'] = m;
      });
      ui.render();
    }
  });
}

function sheetCard(sheet, first, locked, ui) {
  const value = (line) => first && part('s4').findings?.['1']?.[line.id];
  const row = (line, after) => h('li', { class: `run-line${after ? ' after' : ''}${value(line) ? ' logged' : ''}${first ? '' : ' single'}` },
    h('div', {}, line.head ? h('div', { class: 'head' }, line.head) : null, line.sub ? h('div', { class: 'sub' }, line.sub) : null, h('p', {}, line.text)),
    first ? findingSelect(line, locked, ui) : null);
  const records = (list) => h('dl', { class: 'records mono' }, list.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));
  return h('section', { class: 'card run' },
    h('div', { class: 'card-head' }, icon(sheet.id === 'sheet' ? 'clipboard' : sheet.id === 'c3' ? 'warning' : 'package', 40), h('h2', {}, sheet.title)),
    h('div', { class: 'run-meta' }, sheet.meta.map((m) => h('span', { class: 'chip' }, m))),
    sheet.file.map((f) => h('div', { class: 'note' }, f)),
    sheet.facts ? records(sheet.facts) : null,
    h('ul', { class: 'run-lines' }, sheet.lines.map((l) => row(l))),
    sheet.events.length ? [h('h3', {}, 'After the run'), h('ul', { class: 'run-lines' }, sheet.events.map((e) => row(e, true)))] : null,
    sheet.records.length ? [h('h3', {}, 'Records after the run'), records(sheet.records)] : null);
}

function runsTab(locked, ui) {
  const runs = state.attempt.runs;
  ui.run = Math.min(ui.run ?? 0, runs.length - 1);
  const used = runs.length - 1;
  const first = ui.run === 0;
  const retest = async () => {
    ui.busy = true; ui.message = null; ui.render();
    const r = await testRun('retest');
    ui.busy = false;
    if (r.ok) ui.run = state.attempt.runs.length - 1;
    else if (r.code === 'unchanged') ui.message = 'No change since the last run.';
    else if (r.code === 'offline') ui.message = 'Connection lost. Retest not run.';
    ui.render();
  };
  return [
    h('div', { class: 'card runbar' },
      h('div', { class: 'row', role: 'group', 'aria-label': 'Runs' }, runs.map((r, i) => h('button', {
        type: 'button', id: `run-${i}`, class: `btn btn-small ${ui.run === i ? 'btn-primary' : 'btn-line'}`, 'aria-pressed': ui.run === i ? 'true' : 'false',
        onclick: () => { ui.run = i; ui.render(); }
      }, RUN_NAMES[i]))),
      h('div', { class: 'row' },
        first ? h('span', { class: 'chip' }, `${logged().length} findings logged`) : null,
        first && logged().length >= state.attempt.cap ? badge('Finding limit reached', 'warn') : null,
        h('span', { class: 'chip' }, `${used} of 2 retests used`),
        h('button', { type: 'button', id: 'retest', class: 'btn btn-line btn-small', disabled: locked || used >= 2 || ui.busy, onclick: retest }, ui.busy ? 'Running' : 'Retest'))),
    ui.message ? h('p', { class: 'note', role: 'status' }, ui.message) : null,
    runs[ui.run].sheets.map((sheet) => sheetCard(sheet, first, locked, ui))
  ];
}

export function changesBetween() {
  const before = part('s2'), after = part('s4').work ?? {}, cb = part('s3'), ca = part('s4').sheet ?? {};
  const out = [];
  const name = (list, id) => list.find((x) => x.id === id)?.name;
  const diffList = (a = [], b = [], list, noun) => {
    for (const id of b.filter((x) => !a.includes(x))) out.push(`${noun} added: ${name(list, id)}`);
    for (const id of a.filter((x) => !b.includes(x))) out.push(`${noun} removed: ${name(list, id)}`);
    const common = a.filter((x) => b.includes(x)), now = b.filter((x) => a.includes(x));
    if (common.join() !== now.join()) out.push(`${noun} order changed`);
  };
  diffList(before.order, after.order, C.blocks, 'Step');
  for (const id of after.order ?? []) {
    const x = before.steps?.[id] ?? {}, y = after.steps?.[id] ?? {};
    for (const [k, label] of [['role', 'role'], ['record', 'record'], ['crit', 'pass criterion'], ['fail', 'failure handling']]) {
      if ((x[k] ?? null) !== (y[k] ?? null)) out.push(`${name(C.blocks, id)}: ${label}`);
    }
  }
  for (const f of C.fallback) if ((before.fallback?.[f.id] ?? null) !== (after.fallback?.[f.id] ?? null)) out.push(`Outage fallback: ${f.label.toLowerCase()}`);
  diffList(cb.order, ca.order, C.lines, 'Sheet line');
  for (const id of ca.order ?? []) {
    const x = cb.items?.[id] ?? {}, y = ca.items?.[id] ?? {};
    if ((x.ev ?? null) !== (y.ev ?? null)) out.push(`Sheet line “${name(C.lines, id)}”: evidence`);
    if ((x.fa ?? null) !== (y.fa ?? null)) out.push(`Sheet line “${name(C.lines, id)}”: fail action`);
  }
  return out;
}

export function problemRows() {
  const run = state.attempt?.runs?.[0];
  if (!run) return [];
  const rows = [];
  const map = part('s4').findings?.['1'] ?? {};
  for (const sheet of run.sheets) {
    for (const line of [...sheet.lines, ...sheet.events]) {
      if (map[line.id]) rows.push([sheet.title, line.head || 'After the run', FINDINGS[map[line.id] - 1]]);
    }
  }
  return rows;
}

function recordTab() {
  const problems = problemRows();
  const changes = changesBetween();
  const meta = (dt, dd) => [h('dt', {}, dt), h('dd', {}, dd)];
  return h('article', { class: 'doc' },
    docHead({ title: 'Test record', id: 'HW-SOP-ORD-01', version: 'v0.2' }),
    h('div', { class: 'doc-body' },
      h('dl', { class: 'records' }, meta('Date', 'Monday 26 October 2026'), meta('Tester', 'Ifeoma Danjuma'), meta('Version tested', 'v0.2'), meta('Runs', String(state.attempt.runs.length))),
      h('section', {}, h('h3', {}, 'Problems'), problems.length ? h('ul', {}, problems.map(([a, b, c]) => h('li', {}, `${a}. ${b}: ${c}`))) : h('p', { class: 'muted' }, 'None logged')),
      h('section', {}, h('h3', {}, 'Changes'), changes.length ? h('ul', {}, changes.map((c) => h('li', {}, c))) : h('p', { class: 'muted' }, 'None made'))));
}

function approvalTab(locked, ui) {
  const s = part('s4');
  const sub = s.sub ?? {};
  const set = (k, v) => { put('s4', (o) => { o.sub = { ...o.sub, [k]: v }; }); ui.render(); };
  const field = (k, label, order) => bank({ id: `sub-${k}`, label, list: C.s4[k], value: sub[k], disabled: locked, order, cards: false, onChange: (v) => set(k, v) });
  const send = async () => {
    const ok = await ask({ title: 'Submit for approval', body: ['The working copy and findings are locked once submitted.'], actions: [[false, 'Back'], [true, 'Submit for approval', 'btn-primary']] });
    if (!ok) return;
    put('s4', (o) => { o.sent = true; });
    ui.render();
  };
  return h('section', { class: 'card stack-v' },
    h('div', { class: 'card-head' }, icon('lock', 40), h('h2', {}, 'Approval request')),
    h('div', { class: 'grid-3' }, field('version', 'Version', 'number'), field('status', 'Status'), field('approver', 'Approver')),
    s.sent
      ? h('div', { class: 'row stamp-row', role: 'status' },
        h('span', { class: 'stamp' }, 'Approved', h('small', {}, 'Ngozi Eze, Operations Manager')),
        h('p', {}, 'SOP v1.0 issued Tuesday 3 November 2026'))
      : h('div', {}, h('button', { type: 'button', id: 'send', class: 'btn btn-primary', disabled: locked || !(sub.version && sub.status && sub.approver), onclick: send }, 'Submit for approval')));
}

export function stage4({ locked, ui }) {
  const a = state.attempt;
  if (!a.runs.length) {
    if (!ui.starting && !ui.failed && !locked) {
      ui.starting = true;
      testRun('first').then((r) => { ui.starting = false; ui.failed = !r.ok; ui.render(); });
    }
    return h('section', { class: 'card centered stack-v', role: 'status' }, icon('tools', 56),
      ui.failed
        ? [h('p', {}, 'Connection lost. The run has not started.'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { ui.failed = false; ui.render(); } }, 'Try again')]
        : h('p', {}, 'Run in progress'));
  }
  ui.tab ??= 'runs';
  ui.sop ??= {};
  ui.sheet ??= {};
  const s = part('s4');
  const frozen = locked || !!s.sent;
  const set = (key) => (mutate, uiOnly) => {
    if (!uiOnly) put('s4', (o) => { o[key] ??= structuredClone(part(key === 'work' ? 's2' : 's3')); mutate(o[key]); });
    ui.render();
  };
  const bar = tabs({ id: 's4', value: ui.tab, items: [['runs', 'Run sheets'], ['sop', 'SOP v0.2'], ['sheet', 'Dispatch sheet v0.2'], ['record', 'Test record'], ['approval', 'Approval']], onChange: (v) => { ui.tab = v; ui.render(); } });
  const body = ui.tab === 'runs' ? runsTab(frozen, ui)
    : ui.tab === 'sop' ? sopStudio({ prefix: 'r', work: s.work ?? part('s2'), set: set('work'), ui: ui.sop, locked: frozen, version: 'v0.2', status: 'Draft' })
      : ui.tab === 'sheet' ? sheetBuilder({ prefix: 'rc', sheet: s.sheet ?? part('s3'), set: set('sheet'), ui: ui.sheet, locked: frozen, version: 'v0.2', status: 'Draft' })
        : ui.tab === 'record' ? recordTab() : approvalTab(locked || !!s.sent, ui);
  return [
    h('section', { class: 'card tester' },
      h('span', { class: 'avatar large', 'aria-hidden': 'true' }, 'ID'),
      h('p', {}, 'Ifeoma Danjuma starts Monday. She will run orders from the SOP and the dispatch sheet as written. She has no other instructions.')),
    bar,
    h('div', { class: 'stack-v', role: 'tabpanel', id: 's4-panel', 'aria-labelledby': `s4-tab-${ui.tab}` }, body)
  ];
}
