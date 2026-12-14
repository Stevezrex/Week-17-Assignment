import { h, icon, glyph, paint } from '../lib/dom.js';
import { C } from '../lib/util.js';
import { state } from '../lib/store.js';
import { trackerRows } from './progress.js';
import { openReference, initials } from './reference.js';

const SAVE_WORDS = { saved: 'Saved', saving: 'Saving', waiting: 'Waiting for signal', submitted: 'Submitted' };

export function showSaveState(v) {
  const el = document.getElementById('save');
  if (!el) return;
  el.className = `save ${v}`;
  el.textContent = SAVE_WORDS[v] ?? 'Saved';
}

function side({ title, name, body }) {
  const d = h('dialog', { class: 'panel slim', 'aria-labelledby': 'side-title' },
    h('div', { class: 'panel-head' }, icon(name, 32), h('h2', { id: 'side-title' }, title),
      h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': `Close ${title}`, onclick: () => d.close() }, glyph('close'))));
  d.append(h('div', { class: 'panel-body' }, body(d)));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

export function openTracker() {
  side({ title: 'Tracker', name: 'check', body: () => h('ul', { class: 'tracker' }, trackerRows().map(([label, status]) => h('li', {},
    h('span', { class: `mark${status === 'Complete' ? ' has' : ''}` }, status === 'Complete' ? icon('check', 30) : null),
    h('span', {}, label),
    h('span', { class: 'small muted' }, status)))) });
}

function stageButtons(go, prefix) {
  const furthest = state.attempt.stage;
  return C.stageNames.map((name, i) => {
    const n = i + 1;
    const locked = n > furthest;
    const done = n < furthest;
    return h('li', {}, h('button', {
      type: 'button', id: `${prefix}-${n}`, class: `nav${done ? ' done' : ''}`, 'aria-current': state.view === n ? 'step' : null, disabled: locked, onclick: () => go(n)
    }, icon(C.stageIcons[i], 28), h('span', {}, name, h('small', {}, done ? `Stage ${n}, locked in` : `Stage ${n}`))));
  });
}

function railNodes(go, prefix) {
  const tool = (name, text, fn) => h('li', {}, h('button', { type: 'button', class: 'nav', id: `${prefix}-${text}`, onclick: fn }, icon(name, 28), h('span', {}, text)));
  return [h('h2', {}, 'Work queue'), h('ul', {}, stageButtons(go, prefix)),
    h('h2', {}, 'Tools'), h('ul', {}, tool('books', 'Reference Centre', () => openReference()), tool('check', 'Tracker', openTracker))];
}

export function buildShell(root, { go, onSubmit, onLogout, onReset }) {
  const bar = h('header', { class: 'topbar' },
    h('div', { class: 'brand' }, h('img', { src: '/assets/img/mark.v1.svg', alt: '' }), h('strong', {}, 'Hearthwell Operations')),
    h('div', { class: 'context' }, 'Order Operations Assistant', h('br'), h('span', { class: 'mono' }, 'HW-SOP-ORD-01')),
    h('span', { class: 'spacer' }),
    h('span', { id: 'save', class: 'save', role: 'status', 'aria-live': 'polite' }, 'Saved'),
    h('span', { class: 'who' }, h('span', { class: 'avatar', 'aria-hidden': 'true' }, initials(state.name)), h('span', { class: 'name' }, state.name)),
    h('button', { type: 'button', id: 'top-reset', class: 'btn btn-quiet btn-small wide-only', onclick: onReset }, 'Reset'),
    h('button', { type: 'button', id: 'top-submit', class: 'btn btn-line btn-small', onclick: onSubmit }, h('span', { class: 'wide-only' }, 'Submit and log out'), h('span', { class: 'narrow-only' }, 'Submit')),
    h('button', { type: 'button', id: 'top-logout', class: 'btn btn-quiet btn-small', onclick: onLogout }, 'Log out'));
  const rail = h('nav', { class: 'rail', id: 'rail', 'aria-label': 'Work queue' });
  const content = h('main', { class: 'content', id: 'content', tabindex: '-1' });
  const foot = h('div', { class: 'footbar', id: 'footbar', role: 'region', 'aria-label': 'Progress' });
  const dockButton = (name, text, fn, id) => h('button', { type: 'button', id, onclick: fn }, icon(name, 26), h('span', {}, text));
  const dock = h('nav', { class: 'dock', 'aria-label': 'Dock' },
    dockButton('clipboard', 'Work', () => side({ title: 'Work queue', name: 'clipboard', body: (d) => h('nav', { class: 'rail in-panel' }, h('ul', {}, stageButtons((n) => { d.close(); go(n); }, 'pq'))) }), 'dock-work'),
    dockButton('books', 'Reference', () => openReference(), 'dock-ref'),
    dockButton('check', 'Tracker', openTracker, 'dock-track'),
    dockButton('tools', 'Reset', onReset, 'dock-reset'));
  root.replaceChildren(
    h('a', { class: 'skip', href: '#content' }, 'Skip to work'),
    bar,
    h('div', { class: 'layout' }, rail, h('div', { class: 'main' }, content, foot)),
    dock);
  showSaveState(state.saveState);
  return { rail, content, foot, refresh() {
    paint(rail, railNodes(go, 'rail'));
    for (const id of ['top-reset', 'dock-reset']) { const b = document.getElementById(id); if (b) b.disabled = !!state.attempt.resetUsed; }
  } };
}
