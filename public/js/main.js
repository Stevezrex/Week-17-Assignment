import { h, icon, ask, paint } from './lib/dom.js';
import { api } from './lib/api.js';
import { C, loadContent } from './lib/util.js';
import { state, on, listen, adopt, change, save, submit, reset, forget, readLocal, persist } from './lib/store.js';
import { buildShell, showSaveState } from './views/shell.js';
import { mail } from './views/common.js';
import { counts, progressText, currentSample, inspected } from './views/progress.js';
import { stage1, stage2, stage3 } from './views/s123.js';
import { stage4 } from './views/s4.js';
import { stage5, stage6, closeInspection } from './views/s56.js';
import { stage7, stage8 } from './views/s78.js';

const root = document.getElementById('app');
const VIEWS = [stage1, stage2, stage3, stage4, stage5, stage6, stage7, stage8];
const CARDS = { 5: 'nov', 8: 'feb' };
const MAX = 3;
let shell = null;
let ui = {};

const title = (t) => { document.title = `${t} | Hearthwell Operations`; };

function closeDialogs() {
  for (const d of document.querySelectorAll('dialog')) d.close();
  document.getElementById('print-root')?.remove();
  document.body.classList.remove('printing');
}

function screen(...nodes) {
  shell = null;
  closeDialogs();
  root.replaceChildren(...nodes);
  window.scrollTo(0, 0);
  root.querySelector('[data-focus]')?.focus({ preventScroll: true });
}

const FAULTS = {
  name: 'Name not accepted.',
  email: 'Email address not accepted.',
  identity: 'These details do not match one record.',
  offline: 'Connection lost.',
  not_configured: 'Service not available.'
};

function gate(message) {
  title('Sign in');
  const error = h('p', { class: 'error', role: 'alert', hidden: !message }, message ?? '');
  const button = h('button', { type: 'submit', class: 'btn btn-primary' }, 'Sign in');
  const name = h('input', { id: 'name', type: 'text', autocomplete: 'name', required: true, maxlength: 80 });
  const email = h('input', { id: 'email', type: 'email', autocomplete: 'email', required: true, maxlength: 120 });
  const form = h('form', { class: 'card gate-card', onsubmit: async (e) => {
    e.preventDefault();
    button.disabled = true;
    error.hidden = true;
    try {
      const res = await api('session', { name: name.value, email: email.value });
      state.token = res.token;
      state.name = res.name;
      adopt(res);
      route();
    } catch (x) {
      error.textContent = FAULTS[x.code] ?? 'Sign in failed.';
      error.hidden = false;
      button.disabled = false;
    }
  } },
  h('h1', {}, 'Hearthwell Operations'),
  error,
  h('div', { class: 'field' }, h('label', { class: 'label', for: 'name' }, 'Full name'), name),
  h('div', { class: 'field' }, h('label', { class: 'label', for: 'email' }, 'Email address'), email),
  button);
  screen(h('main', { class: 'gate' },
    h('div', { class: 'gate-art' },
      h('img', { class: 'logo', src: '/assets/img/logo-dark.v1.svg', alt: 'Hearthwell Home & Living' }),
      h('img', { class: 'parcels', src: '/assets/img/parcels.v1.svg', alt: '' }),
      h('p', {}, `${C.company.legal}. ${C.company.rc}.`)),
    h('div', { class: 'gate-form' }, form)));
}

function topOnly(...buttons) {
  return h('header', { class: 'topbar' },
    h('div', { class: 'brand' }, h('img', { src: '/assets/img/mark.v1.svg', alt: '' }), h('strong', {}, 'Hearthwell Operations')),
    h('span', { class: 'spacer' }), buttons);
}

const signOut = () => { forget(); gate(); };

function startScreen() {
  title('Start shift');
  const error = h('p', { class: 'error', role: 'alert', hidden: true });
  const left = state.attemptsUsed < MAX;
  const button = h('button', { type: 'button', class: 'btn btn-primary', 'data-focus': true, onclick: async () => {
    button.disabled = true;
    try {
      const res = await api('start', { token: state.token });
      adopt(res);
      ui = {};
      route();
    } catch (x) {
      if (x.code === 'session_ended') return fatal(x);
      error.textContent = x.code === 'offline' ? 'Connection lost. The shift has not started.' : 'The shift has not started.';
      error.hidden = false;
      button.disabled = false;
    }
  } }, 'Start shift');
  screen(topOnly(h('button', { type: 'button', class: 'btn btn-quiet btn-small', onclick: signOut }, 'Log out')),
    h('main', { class: 'center-screen' }, h('section', { class: 'card narrow centered stack-v' },
      h('img', { class: 'parcel-done', src: '/assets/img/parcels.v1.svg', alt: '' }),
      h('h1', {}, 'Order Operations Assistant'),
      h('p', {}, state.name),
      h('p', { class: 'chip' }, `Attempts used: ${state.attemptsUsed} of ${MAX}`),
      error,
      left ? button : h('p', {}, 'All three attempts used'))));
}

function briefScreen() {
  title('Work order');
  screen(topOnly(), h('main', { class: 'center-screen' }, h('div', { class: 'narrow' },
    h('img', { class: 'parcel-done', src: '/assets/img/parcels.v1.svg', alt: '' }),
    mail(C.emails.brief),
    h('button', { type: 'button', class: 'btn btn-primary', 'data-focus': true, onclick: () => { state.seen.brief = true; persist(); work(); } }, 'Open Work order'))));
}

function endScreen() {
  title('Shift submitted');
  screen(topOnly(), h('main', { class: 'center-screen' }, h('section', { class: 'card narrow centered stack-v' },
    h('img', { class: 'parcel-done', src: '/assets/img/parcel-done.v1.svg', alt: '' }),
    h('h1', { tabindex: '-1', 'data-focus': true }, 'Shift submitted'),
    h('p', {}, `Attempts used: ${state.attemptsUsed} of ${MAX}`),
    h('button', { type: 'button', class: 'btn btn-line', onclick: signOut }, 'Back to sign in'))));
}

function route() {
  if (!state.attempt) return startScreen();
  if (state.attempt.status !== 'open') return endScreen();
  if (!state.seen.brief && state.attempt.stage === 1) return briefScreen();
  work();
}

function work() {
  closeDialogs();
  shell = buildShell(root, { go, onSubmit: () => finish('learner'), onLogout: () => finish('logout'), onReset: doReset });
  render();
  window.scrollTo(0, 0);
}

function go(n) {
  if (n > state.attempt.stage) return;
  state.view = n;
  persist();
  render();
  window.scrollTo(0, 0);
  shell.content.focus({ preventScroll: true });
}

function uiFor(n) {
  ui[n] ??= {};
  ui[n].render = () => { if (shell && state.view === n) render(); };
  return ui[n];
}

function render() {
  if (!shell || !state.attempt) return;
  const n = state.view;
  const name = C.stageNames[n - 1];
  title(name);
  shell.refresh();
  const locked = n < state.attempt.stage;
  const card = CARDS[n];
  if (card && !state.seen[card] && !locked) {
    const m = C.emails[card];
    paint(shell.content, h('div', { class: 'narrow timecard' },
      h('div', { class: 'row' }, icon('calendar', 64), h('h1', { class: 'date-big' }, m.date)),
      mail(m, { level: 'h2' }),
      h('button', { type: 'button', id: 'open-card', class: 'btn btn-primary', onclick: () => { state.seen[card] = true; persist(); render(); window.scrollTo(0, 0); } }, `Open ${name}`)));
    shell.foot.hidden = true;
    return;
  }
  shell.foot.hidden = false;
  paint(shell.content, [
    h('div', { class: 'page-head' }, icon(C.stageIcons[n - 1], 64), h('div', {}, h('h1', {}, name), h('span', { class: 'kicker' }, `Stage ${n} of 8`))),
    h('p', { class: 'prompt' }, C.prompts[n - 1]),
    VIEWS[n - 1]({ locked, ui: uiFor(n) })
  ]);
  paint(shell.foot, footer(n, locked));
}

function inspectionCount() {
  const rows = currentSample();
  const results = state.attempt.answers.s6?.results ?? {};
  return [rows.filter((o) => inspected(results[o.ref])).length, rows.length];
}

function footer(n, locked) {
  if (locked) {
    return [h('div', { class: 'left' }, h('span', { class: 'chip' }, 'Locked')),
      h('div', { class: 'right' }, h('button', { type: 'button', id: 'back', class: 'btn btn-primary', onclick: () => go(state.attempt.stage) }, 'Back to current stage'))];
  }
  const blocked = n === 4 && !(state.attempt.runs.length && state.attempt.answers.s4?.sent);
  if (n === 6 && !state.attempt.answers.s6?.closed) {
    const [done, of] = inspectionCount();
    return [h('div', { class: 'left' }, h('span', { class: 'chip' }, progressText(n))),
      h('div', { class: 'right' }, h('button', { type: 'button', id: 'close-insp', class: 'btn btn-primary', disabled: done < of, onclick: () => closeInspection(uiFor(6)) }, 'Close inspection'))];
  }
  return [h('div', { class: 'left' }, h('span', { class: 'chip' }, progressText(n))),
    h('div', { class: 'right' }, n === 8
      ? h('button', { type: 'button', id: 'finish', class: 'btn btn-primary', onclick: () => finish('learner') }, 'Submit and log out')
      : h('button', { type: 'button', id: 'continue', class: 'btn btn-primary', disabled: blocked, onclick: next }, 'Continue'))];
}

const unset = (n) => { const [done, of] = counts(n); return Math.max(0, of - done); };
const unsetText = (k) => (k === 1 ? '1 field is not set.' : `${k} fields are not set.`);

async function next() {
  const n = state.view;
  const missing = n === 4 ? 0 : unset(n);
  const ok = await ask({
    title: `Lock stage ${n} and continue`,
    body: ['Entries in a locked stage cannot be changed.', missing ? unsetText(missing) : null].filter(Boolean),
    actions: [[false, 'Back'], [true, 'Continue', 'btn-primary']]
  });
  if (!ok || !state.attempt || state.view !== n) return;
  state.attempt.stage = n + 1;
  state.view = n + 1;
  change(() => {});
  save();
  render();
  window.scrollTo(0, 0);
  shell.content.focus({ preventScroll: true });
}

async function finish(source) {
  const n = state.attempt.n;
  const out = source === 'logout';
  const ok = await ask({
    title: out ? 'Log out' : 'Submit and log out',
    body: [out ? `Logging out uses attempt ${n} and submits your saved entries.` : `This ends attempt ${n}. Submitted entries cannot be changed.`,
      state.attempt.stage < 8 ? `Current stage: ${state.attempt.stage} of 8.` : unset(8) ? unsetText(unset(8)) : null].filter(Boolean),
    actions: [[false, 'Back'], [true, out ? 'Log out' : 'Submit and log out', 'btn-primary']]
  });
  if (!ok || !state.attempt) return;
  const buttons = ['top-submit', 'top-logout', 'finish', 'continue'].map((id) => document.getElementById(id)).filter(Boolean);
  buttons.forEach((b) => { b.disabled = true; });
  if (await submit(source)) return endScreen();
  buttons.forEach((b) => { b.disabled = false; });
  if (state.saveState === 'waiting') await ask({ title: 'Not submitted', body: ['Connection lost. Your entries are kept on this device.'], actions: [[true, 'Close', 'btn-primary']] });
}

async function doReset() {
  if (state.attempt.resetUsed) return;
  const ok = await ask({
    title: `Reset attempt ${state.attempt.n}`,
    body: ['All entries in this attempt are cleared and the shift starts again. One reset is allowed in each attempt.'],
    actions: [[false, 'Back'], [true, 'Reset', 'btn-primary']]
  });
  if (!ok) return;
  if (await reset()) { ui = {}; briefScreen(); return; }
  if (state.saveState === 'waiting') await ask({ title: 'Not reset', body: ['Connection lost.'], actions: [[true, 'Close', 'btn-primary']] });
}

let handling = false;
async function fatal(e) {
  if (handling) return;
  handling = true;
  try {
    if (e.code === 'session_ended') { forget(); gate('This session has ended.'); }
    else if (e.code === 'submitted') {
      try { const res = await api('session', { action: 'resume', token: state.token }); state.attemptsUsed = res.attemptsUsed; } catch { }
      state.attempt = null;
      persist();
      endScreen();
    } else if (e.code === 'stale' || e.code === 'locked') {
      try {
        const res = await api('session', { action: 'resume', token: state.token });
        state.dirty = false;
        persist();
        adopt({ ...res, attempt: res.attempt });
        ui = {};
        route();
        await ask({ title: 'Saved copy loaded', body: ['The entries on this device were older than the saved copy.'], actions: [[true, 'Close', 'btn-primary']] });
      } catch { forget(); gate('Connection lost.'); }
    } else await ask({ title: 'Not saved', body: ['The last change was not accepted.'], actions: [[true, 'Close', 'btn-primary']] });
  } finally { handling = false; }
}

async function boot() {
  try { await loadContent(); } catch {
    root.replaceChildren(h('main', { class: 'center-screen' }, h('section', { class: 'card narrow centered stack-v' }, h('p', {}, 'Connection lost.'), h('button', { type: 'button', class: 'btn btn-primary', onclick: boot }, 'Try again'))));
    return;
  }
  on('saveState', showSaveState);
  on('fatal', fatal);
  listen();
  const local = readLocal();
  if (!local?.token) return gate();
  state.token = local.token;
  state.name = local.name;
  try {
    adopt(await api('session', { action: 'resume', token: local.token }));
    route();
  } catch (e) {
    if (e.code === 'offline') {
      screen(topOnly(), h('main', { class: 'center-screen' }, h('section', { class: 'card narrow centered stack-v' }, h('p', {}, 'Connection lost.'), h('button', { type: 'button', class: 'btn btn-primary', onclick: boot }, 'Try again'))));
    } else { forget(); gate(e.code === 'session_ended' ? 'This session has ended.' : undefined); }
  }
}

boot();
