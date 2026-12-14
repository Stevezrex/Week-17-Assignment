import { h, s, ask, badge, paint } from '../lib/dom.js';
import { api } from '../lib/api.js';
import { exportRecords, statusText, when } from './export.js';

const ASSESSMENT = 'week17-hearthwell-sop';
const CACHE = 'hw.w17.assessor.cache';
const SEEN = 'hw.w17.assessor.reviewed';
const VIEWS = [['all', 'All learners'], ['open', 'Open attempts'], ['submitted', 'Submitted attempts']];

const root = document.getElementById('app');
const readJson = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { } };

let records = readJson(CACHE, {});
let reviewed = new Set(readJson(SEEN, []));
const ui = { view: 'all', q: '', open: new Set(), picked: new Set(), busy: false, message: '', format: 'csv', drafts: false, loadedAt: null };

const attemptId = (a) => `${a.learnerId}/${a.n}`;
const mark = (a) => `${ASSESSMENT}|${a.learnerId}|${a.n}|${a.etag}`;
const isRead = (a) => reviewed.has(mark(a));

function learners() {
  const people = new Map();
  for (const [key, r] of Object.entries(records)) {
    if (key.startsWith('learner/')) people.set(r.data.id, { ...r.data, attempts: [null, null, null] });
  }
  for (const [key, r] of Object.entries(records)) {
    if (!key.startsWith('attempt/')) continue;
    const p = people.get(r.data.learnerId);
    if (p && r.data.n >= 1 && r.data.n <= 3) p.attempts[r.data.n - 1] = { ...r.data, etag: r.etag };
  }
  return [...people.values()].sort((a, b) => a.name.localeCompare(b.name));
}

async function refresh() {
  ui.busy = true; ui.message = ''; render();
  try {
    const known = Object.fromEntries(Object.entries(records).map(([k, r]) => [k, r.etag]));
    const res = await api('assessor-data', { known });
    const keep = new Set(res.keys);
    const next = Object.fromEntries(Object.entries(records).filter(([k]) => keep.has(k)));
    for (const r of res.records) next[r.key] = { etag: r.etag, data: r.data };
    records = next;
    writeJson(CACHE, records);
    ui.loadedAt = new Date();
    const live = new Set(learners().flatMap((p) => p.attempts.filter(Boolean).map(attemptId)));
    for (const id of ui.picked) if (!live.has(id)) ui.picked.delete(id);
  } catch (e) {
    if (e.code === 'session_ended') return login();
    ui.message = e.code === 'offline' ? 'Connection lost. Showing the records last loaded.' : 'Records could not be loaded.';
  }
  ui.busy = false; render();
}

function login(error = '') {
  const input = h('input', { type: 'password', id: 'passcode', autocomplete: 'current-password', required: true });
  const button = h('button', { type: 'submit', class: 'btn btn-primary' }, 'Sign in');
  const form = h('form', { class: 'card stack-v', onsubmit: async (e) => {
    e.preventDefault();
    button.disabled = true;
    try {
      await api('assessor-login', { passcode: input.value });
      ui.busy = false;
      dashboard();
      refresh();
    } catch (err) {
      login(err.code === 'passcode' ? 'Passcode not accepted.'
        : err.code === 'locked' ? 'Sign in is locked after repeated wrong passcodes. Try again in 15 minutes.'
          : err.code === 'not_configured' ? 'ASSESSOR_PASSCODE or SESSION_SECRET is not set on this site.'
            : 'Connection lost.');
    }
  } },
    h('div', { class: 'brand-row' }, h('img', { src: '/assets/img/mark.v1.svg', alt: '', width: 36, height: 36 }), h('h1', {}, 'Assessor')),
    h('div', { class: 'field' }, h('label', { class: 'label', for: 'passcode' }, 'Passcode'), input),
    error ? h('p', { class: 'as-error', role: 'alert' }, error) : null,
    button);
  main = null;
  root.replaceChildren(h('main', { class: 'as-login' }, form));
  input.focus();
}

async function signOut() {
  try { await api('assessor-login', { action: 'logout' }); } catch { }
  records = {};
  try { localStorage.removeItem(CACHE); } catch { }
  ui.picked.clear(); ui.open.clear(); ui.q = ''; ui.view = 'all';
  login();
}

function setReviewed(attempts, on) {
  for (const a of attempts) { if (on) reviewed.add(mark(a)); else reviewed.delete(mark(a)); }
  writeJson(SEEN, [...reviewed]);
  render();
}

async function closeAll() {
  let open;
  try { open = (await api('assessor-close', {})).open; } catch (e) {
    if (e.code === 'session_ended') return login();
    ui.message = 'Connection lost. Nothing was closed.'; return render();
  }
  if (!open) { await ask({ title: 'Close all active attempts', body: ['No attempts are open.'], actions: [[true, 'Close', 'btn-primary']] }); return; }
  const ok = await ask({
    title: 'Close all active attempts',
    body: [`${open} open ${open === 1 ? 'attempt' : 'attempts'} will be submitted and marked.`, 'Only answers already saved to the server can be included. Closed attempts stay used.'],
    actions: [[false, 'Back'], [true, `Close ${open}`, 'btn-primary']]
  });
  if (!ok) return;
  try {
    const { closed } = await api('assessor-close', { confirm: true });
    await refresh();
    ui.message = `${closed} ${closed === 1 ? 'attempt' : 'attempts'} closed.`;
  } catch (e) {
    if (e.code === 'session_ended') return login();
    ui.message = 'Connection lost. Refresh to see which attempts were closed.';
  }
  render();
}

async function runExport(rows, label) {
  const usable = rows.filter((r) => r.attempt.status !== 'open' || ui.drafts);
  if (!usable.length) {
    ui.message = rows.length ? 'Only open attempts are in this selection. Tick "Include open attempts as drafts" to export them.' : 'There are no attempts to export.';
    return render();
  }
  ui.message = 'Preparing the file'; render();
  try {
    const name = await exportRecords(ui.format, usable, label);
    ui.message = `${name} saved to your downloads.`;
  } catch (e) {
    console.error(e);
    ui.message = 'The file could not be made. Try again.';
  }
  render();
}
const rowsFor = (people, filter = () => true) => people.flatMap((p) => p.attempts.filter((a) => a && filter(a)).map((a) => ({ learner: p, attempt: a })));

let main = null;
function dashboard() {
  main = h('main', { class: 'as-main', id: 'content' });
  root.replaceChildren(
    h('a', { class: 'skip', href: '#content' }, 'Skip to records'),
    h('header', { class: 'as-top' },
      h('img', { src: '/assets/img/mark.v1.svg', alt: '' }), h('strong', {}, 'Hearthwell Operations'), badge('Assessor', 'info'),
      h('span', { class: 'spacer' }),
      h('button', { type: 'button', id: 'refresh', class: 'btn btn-primary btn-small', onclick: refresh }, 'Refresh'),
      h('button', { type: 'button', id: 'close-all', class: 'btn btn-line btn-small', onclick: closeAll }, 'Close all active attempts'),
      h('button', { type: 'button', id: 'sign-out', class: 'btn btn-quiet btn-small', onclick: signOut }, 'Sign out')),
    main);
  render();
}

const chevron = (open) => s('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, s('path', { d: open ? 'M3 10l5-5 5 5' : 'M3 6l5 5 5-5' }));
const field = (dt, dd, cls) => h('div', { class: cls }, h('dt', {}, dt), h('dd', {}, dd));

function attemptItem(learner, a, i) {
  if (!a) return h('li', { class: 'attempt none' }, h('div', {}, h('strong', {}, `Attempt ${i + 1}`), ': Not started'));
  const id = attemptId(a);
  const read = isRead(a);
  const done = a.status === 'submitted';
  return h('li', { class: `attempt ${read ? 'seen' : 'unread'}` },
    h('input', { type: 'checkbox', id: `pick-${a.learnerId}-${a.n}`, checked: ui.picked.has(id), 'aria-label': `Select attempt ${a.n} by ${learner.name}`,
      onchange: (e) => { if (e.target.checked) ui.picked.add(id); else ui.picked.delete(id); render(); } }),
    h('div', {},
      h('h3', {}, `Attempt ${a.n}`, read ? badge('Reviewed') : badge('Not reviewed', 'bad')),
      h('dl', {},
        field('Status', statusText(a)),
        done ? field('Submitted', when(a.submittedAt)) : field('Started', when(a.startedAt)),
        done ? field('Score', `${a.score} of 120`) : null,
        done ? field('Result', a.result) : null,
        done ? field('Checkpoint', a.checkpoint ? 'Met' : 'Not met') : null,
        done ? field('Critical failures', a.criticalFailures.length ? h('ul', {}, a.criticalFailures.map((c) => h('li', {}, c))) : 'None', 'wide') : null,
        done && a.stages ? field('Marks by stage', h('div', { class: 'stage-marks' }, a.stages.map((v, k) => h('span', {}, `${k + 1}: ${v}/${MAX[k]}`))), 'wide') : null)),
    h('button', { type: 'button', id: `ex-${a.learnerId}-${a.n}`, class: 'btn btn-line btn-small', onclick: () => runExport([{ learner, attempt: a }], `${learner.name} attempt ${a.n}`) }, 'Export attempt'));
}
const MAX = [7.2, 36, 16.8, 19.2, 7.2, 10.8, 13.2, 9.6];

function learnerItem(p) {
  const mine = p.attempts.filter(Boolean);
  const unread = mine.filter((a) => !isRead(a)).length;
  const openCount = mine.filter((a) => a.status === 'open').length;
  const submitted = mine.filter((a) => a.status === 'submitted');
  const best = submitted.length ? Math.max(...submitted.map((a) => a.score)) : null;
  const expanded = ui.open.has(p.id);
  const all = mine.length > 0 && mine.every((a) => ui.picked.has(attemptId(a)));
  const some = mine.some((a) => ui.picked.has(attemptId(a)));
  const box = h('input', { type: 'checkbox', id: `all-${p.id}`, checked: all, disabled: !mine.length, 'aria-label': `Select all attempts by ${p.name}`,
    onchange: (e) => { for (const a of mine) { if (e.target.checked) ui.picked.add(attemptId(a)); else ui.picked.delete(attemptId(a)); } render(); } });
  box.indeterminate = some && !all;
  return h('li', { class: `learner ${unread ? 'unread' : mine.length ? 'seen' : ''}` },
    h('div', { class: 'learner-head' }, box,
      h('button', { type: 'button', id: `open-${p.id}`, class: 'learner-open', 'aria-expanded': expanded ? 'true' : 'false',
        onclick: () => { if (expanded) ui.open.delete(p.id); else ui.open.add(p.id); render(); } },
        chevron(expanded),
        h('span', { class: 'who-name' }, p.name),
        h('span', { class: 'mail-line' }, p.emails.join(', ')),
        h('span', { class: 'tags' },
          badge(`${p.attemptsUsed} of 3 used`),
          openCount ? badge('Open', 'info') : null,
          best === null ? null : badge(`Best ${best}`, submitted.some((a) => a.result === 'Pass') ? 'ok' : 'warn'),
          unread ? badge(`${unread} not reviewed`, 'bad') : null))),
    expanded ? [h('ul', { class: 'attempts' }, p.attempts.map((a, i) => attemptItem(p, a, i)),
      mine.length ? h('li', {}, h('button', { type: 'button', id: `exl-${p.id}`, class: 'btn btn-line btn-small', onclick: () => runExport(rowsFor([p]), p.name) }, 'Export learner')) : null)] : null);
}

function render() {
  if (!main) return;
  const people = learners();
  const attempts = people.flatMap((p) => p.attempts.filter(Boolean));
  const q = ui.q.trim().toLowerCase();
  const shown = people.filter((p) => (!q || `${p.name} ${p.emails.join(' ')}`.toLowerCase().includes(q))
    && (ui.view === 'all' || p.attempts.some((a) => a?.status === ui.view)));
  const visible = shown.flatMap((p) => p.attempts.filter((a) => a && (ui.view === 'all' || a.status === ui.view)));
  const picked = rowsFor(people, (a) => ui.picked.has(attemptId(a)));
  const count = (dt, n) => h('div', {}, h('dt', {}, dt), h('dd', {}, n));
  const everyShown = visible.length > 0 && visible.every((a) => ui.picked.has(attemptId(a)));
  const refreshButton = document.getElementById('refresh');
  if (refreshButton) { refreshButton.disabled = ui.busy; refreshButton.textContent = ui.busy ? 'Loading' : 'Refresh'; }

  paint(main, [
    h('dl', { class: 'counts' },
      count('Registered learners', people.length),
      count('Open attempts', attempts.filter((a) => a.status === 'open').length),
      count('Submitted attempts', attempts.filter((a) => a.status === 'submitted').length)),
    h('p', { class: 'as-status', role: 'status' }, ui.message || (ui.loadedAt ? `Loaded ${when(ui.loadedAt)}` : '')),
    h('div', { class: 'tabs', role: 'group', 'aria-label': 'Views' }, VIEWS.map(([v, t]) => h('button', { type: 'button', id: `view-${v}`, 'aria-pressed': ui.view === v ? 'true' : 'false', class: 'tab', onclick: () => { ui.view = v; render(); } }, t))),
    h('div', { class: 'card as-bar' },
      h('div', { class: 'field grow' }, h('label', { class: 'label', for: 'search' }, 'Search name or email'),
        h('input', { type: 'search', id: 'search', value: ui.q, autocomplete: 'off', oninput: (e) => { ui.q = e.target.value; render(); } })),
      h('label', { class: 'as-check' }, h('input', { type: 'checkbox', id: 'pick-shown', checked: everyShown, disabled: !visible.length,
        onchange: (e) => { for (const a of visible) { if (e.target.checked) ui.picked.add(attemptId(a)); else ui.picked.delete(attemptId(a)); } render(); } }), 'Select all shown'),
      h('button', { type: 'button', id: 'mark-read', class: 'btn btn-line btn-small', disabled: !picked.length, onclick: () => setReviewed(picked.map((r) => r.attempt), true) }, 'Mark as reviewed'),
      h('button', { type: 'button', id: 'mark-unread', class: 'btn btn-line btn-small', disabled: !picked.length, onclick: () => setReviewed(picked.map((r) => r.attempt), false) }, 'Mark as not reviewed')),
    h('div', { class: 'card as-bar' },
      h('div', { class: 'field' }, h('label', { class: 'label', for: 'format' }, 'Export format'),
        h('select', { id: 'format', onchange: (e) => { ui.format = e.target.value; } }, [['csv', 'CSV'], ['docx', 'DOCX'], ['pdf', 'PDF']].map(([v, t]) => h('option', { value: v, selected: ui.format === v }, t)))),
      h('label', { class: 'as-check' }, h('input', { type: 'checkbox', id: 'drafts', checked: ui.drafts, onchange: (e) => { ui.drafts = e.target.checked; } }), 'Include open attempts as drafts'),
      h('button', { type: 'button', id: 'export-all', class: 'btn btn-line btn-small', onclick: () => runExport(rowsFor(people), 'all learners') }, 'Export all'),
      h('button', { type: 'button', id: 'export-picked', class: 'btn btn-line btn-small', disabled: !picked.length, onclick: () => runExport(picked, 'selected') }, `Export selected (${picked.length})`)),
    shown.length ? h('ul', { class: 'learners' }, shown.map(learnerItem))
      : h('p', { class: 'as-empty' }, people.length ? 'No learners match.' : 'No learners yet.')
  ]);
}

(async () => {
  try {
    if (!(await api('assessor-login', { action: 'check' })).signedIn) return login();
    dashboard();
    refresh();
  } catch (e) {
    if (e.code === 'offline') login('Connection lost.');
    else login(e.code === 'not_configured' ? 'ASSESSOR_PASSCODE or SESSION_SECRET is not set on this site.' : '');
  }
})();
