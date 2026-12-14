import { h, icon } from '../lib/dom.js';

export function mail(m, { plain, heading = true, level = 'h3' } = {}) {
  const row = (dt, dd) => (dd ? [h('dt', {}, dt), h('dd', {}, dd)] : null);
  return h('article', { class: 'mail' },
    h('div', { class: 'mail-head' }, icon('envelope', 40), h('dl', {}, row('From', m.from), row('To', m.to), row('Date', m.date), plain ? null : row('Subject', m.subject))),
    h('div', { class: 'mail-body' }, !plain && heading ? h(level, {}, m.subject) : null, m.body.map((p) => h('p', {}, p))));
}

export function tabs({ id, value, items, onChange }) {
  const open = items.filter((i) => !i[2]).map((i) => i[0]);
  const key = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = open[(open.indexOf(value) + step + open.length) % open.length];
    onChange(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };
  return h('div', { class: 'tabs', role: 'tablist', id: `${id}-tabs`, 'data-scroll': true }, items.map(([v, text, disabled]) =>
    h('button', {
      type: 'button', role: 'tab', class: 'tab', id: `${id}-tab-${v}`, 'aria-selected': v === value ? 'true' : 'false',
      tabindex: v === value ? '0' : '-1', disabled, onclick: () => onChange(v), onkeydown: key
    }, text)));
}
