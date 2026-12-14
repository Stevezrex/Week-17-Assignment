const SVG = 'http://www.w3.org/2000/svg';

function build(el, attrs, kids) {
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.setAttribute('class', v);
    else if (k === 'value' || k === 'checked' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
export const h = (tag, attrs, ...kids) => build(document.createElement(tag), attrs, kids);
export const s = (tag, attrs, ...kids) => build(document.createElementNS(SVG, tag), attrs, kids);

export const icon = (name, size = 28) => h('img', { src: `/assets/icons/${name}.v1.svg`, alt: '', width: size, height: size });

export const slug = (t) => String(t).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

export function select({ id, label, options, value, onChange, disabled, placeholder = 'Not set', hideLabel }) {
  const known = options.some(([v]) => v === value);
  const el = h('select', { id, disabled, class: known ? '' : 'unset', onchange: (e) => onChange(e.target.value || null) },
    h('option', { value: '' }, placeholder),
    options.map(([v, t]) => h('option', { value: v }, t)));
  el.value = known ? value : '';
  return h('div', { class: 'field' }, h('label', { for: id, class: hideLabel ? 'sr' : 'label' }, label), el);
}

function choice({ type, id, name, value, text, on, disabled, off, onChange }) {
  return h('label', { class: `option${on ? ' on' : ''}${off ? ' off' : ''}` },
    h('input', { type, id, name, value, checked: on, disabled, onchange: onChange }),
    h('span', {}, text));
}

export function radios({ id, legend, options, value, onChange, disabled, hideLegend }) {
  return h('fieldset', {},
    h('legend', { class: hideLegend ? 'sr' : '' }, legend),
    h('div', { class: 'options' }, options.map(([v, t], i) => choice({
      type: 'radio', id: `${id}-${i}`, name: id, value: v, text: t, on: v === value, disabled, off: disabled,
      onChange: () => onChange(v)
    }))));
}

export function checks({ id, legend, options, values, onChange, disabled, max, hideLegend, grid }) {
  const have = new Set(values ?? []);
  const full = max && have.size >= max;
  return h('fieldset', {},
    h('legend', { class: hideLegend ? 'sr' : '' }, legend),
    h('div', { class: grid ?? 'options' }, options.map(([v, t], i) => {
      const on = have.has(v);
      const off = disabled || (full && !on);
      return choice({
        type: 'checkbox', id: `${id}-${i}`, name: id, value: v, text: t, on, disabled: off, off,
        onChange: (e) => {
          const next = new Set(have);
          if (e.target.checked) next.add(v); else next.delete(v);
          onChange([...next]);
        }
      });
    })));
}

export function number({ id, label, value, onChange, disabled, max = 999 }) {
  return h('div', { class: 'field' },
    h('label', { for: id, class: 'label' }, label),
    h('input', {
      id, type: 'number', min: 0, max, step: 1, inputmode: 'numeric', disabled, value: value ?? '',
      onchange: (e) => {
        const n = e.target.value === '' ? null : Math.max(0, Math.min(max, Math.floor(Number(e.target.value))));
        onChange(Number.isFinite(n) ? n : null);
      }
    }));
}

export const badge = (text, tone) => h('span', { class: `badge ${tone ?? ''}` }, text);

const TONE = { Draft: 'warn', 'In review': 'info', 'Awaiting approval': 'warn', Approved: 'ok', Issued: 'ok', Superseded: '', Archived: '' };
export const statusBadge = (t) => badge(t, TONE[t]);

export function docHead({ title, id, version, status, owner }) {
  const item = (dt, dd, mono) => h('div', {}, h('dt', {}, dt), h('dd', { class: mono ? 'mono' : '' }, dd));
  return h('div', { class: 'doc-head' },
    h('div', { class: 'title' }, h('h2', {}, title)),
    h('dl', { class: 'doc-meta' },
      item('ID', id, true), item('Version', version, true),
      status === undefined ? null : h('div', {}, h('dt', {}, 'Status'), h('dd', {}, status ? statusBadge(status) : 'Not set')),
      owner === undefined ? null : item('Owner', owner || 'Not set')),
    h('span', { class: 'doc-corner', 'aria-hidden': 'true' }));
}

export function table({ head, rows, mono, stack = true, caption }) {
  return h('div', { class: 'table-wrap' }, h('table', { class: `${stack ? 'stack' : ''} ${mono ? 'mono' : ''}` },
    caption ? h('caption', { class: 'sr' }, caption) : null,
    head ? h('thead', {}, h('tr', {}, head.map((t) => h('th', { scope: 'col' }, t)))) : null,
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c, i) => h('td', { 'data-th': head?.[i] }, c)))))));
}

export function ask({ title, body = [], actions }) {
  return new Promise((resolve) => {
    let out = null;
    const d = h('dialog', { 'aria-labelledby': 'dlg-title' },
      h('div', { class: 'dialog-body' },
        h('h2', { id: 'dlg-title' }, title),
        body.map((t) => (t instanceof Node ? t : h('p', {}, t))),
        h('div', { class: 'dialog-actions' }, actions.map(([value, text, kind]) =>
          h('button', { type: 'button', class: `btn ${kind ?? 'btn-line'}`, onclick: () => { out = value; d.close(); } }, text)))));
    d.addEventListener('close', () => { d.remove(); resolve(out); });
    d.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const stops = [...d.querySelectorAll('button, input, select, textarea, [href]')].filter((x) => !x.disabled);
      const i = stops.indexOf(document.activeElement);
      e.preventDefault();
      stops.at((i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length)?.focus();
    });
    document.body.append(d);
    d.showModal();
  });
}

const PATHS = { up: 'M3 10l5-5 5 5', down: 'M3 6l5 5 5-5', remove: 'M4 4l8 8M12 4l-8 8', close: 'M3 3l10 10M13 3L3 13' };
export const glyph = (name) => s('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' }, s('path', { d: PATHS[name] }));
export const iconButton = ({ id, name, label, onClick, disabled }) =>
  h('button', { type: 'button', id, class: 'btn btn-icon', 'aria-label': label, disabled, onclick: onClick }, glyph(name));

export function paint(container, nodes) {
  const active = document.activeElement?.id;
  const y = window.scrollY;
  const scrolls = [...container.querySelectorAll('[data-scroll]')].map((e) => [e.id, e.scrollTop, e.scrollLeft]);
  container.replaceChildren(...[nodes].flat(Infinity).filter(Boolean));
  for (const [id, top, left] of scrolls) { const e = document.getElementById(id); if (e) { e.scrollTop = top; e.scrollLeft = left; } }
  if (active) document.getElementById(active)?.focus({ preventScroll: true });
  window.scrollTo(0, y);
}
