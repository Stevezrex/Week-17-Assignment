import { h, select, radios, docHead, iconButton } from '../lib/dom.js';
import { C, part, textOf, shuffled, same, bank } from '../lib/util.js';
import { stepState, lineState } from './progress.js';

const STATE_WORD = { full: 'complete', part: 'part complete', none: 'not set' };
export const ownerText = () => textOf(C.s1.owner, part('s1').owner);

export function scopeList() {
  const s = part('s1');
  const row = (dt, dd) => [h('dt', {}, dt), h('dd', {}, dd || 'Not set')];
  return h('dl', { class: 'records' },
    row('Process owner', ownerText()),
    row('Starts', textOf(C.s1.trigger, s.trigger)),
    row('Ends', textOf(C.s1.end, s.end)),
    row('Outside this procedure', (s.outScope ?? []).map((id) => textOf(C.s1.outScope, id)).filter(Boolean).join(', ')),
    row('Customer name, phone and address', textOf(C.s1.srcName, s.srcName)),
    row('Payment status', textOf(C.s1.srcPay, s.srcPay)),
    row('Product code', textOf(C.s1.srcCode, s.srcCode)));
}

function sequence({ prefix, items, order, max, set, ui, locked, nameOf, stateOf, noun }) {
  const move = (i, d) => set((o) => { const next = [...o.order]; [next[i], next[i + d]] = [next[i + d], next[i]]; o.order = next; });
  const pool = locked ? null : h('section', { class: 'card' },
    h('div', { class: 'card-head' }, h('h2', {}, noun === 'step' ? 'Process blocks' : 'Check lines'), h('span', { class: 'chip' }, `${order.length} of ${max} added`)),
    h('ul', { class: 'pool grid-2' }, shuffled(`${noun}.pool`, items).map((it) => {
      const used = order.includes(it.id);
      return h('li', { class: used ? 'used' : '' }, h('span', {}, it.name),
        h('button', {
          type: 'button', id: `${prefix}-add-${it.id}`, class: 'btn btn-line btn-small', disabled: used || order.length >= max,
          'aria-label': `${used ? 'Added' : 'Add'}: ${it.name}`,
          onclick: () => { ui.sel = it.id; set((o) => { o.order = [...(o.order ?? []), it.id]; }); }
        }, used ? 'Added' : 'Add'));
    })));

  const list = order.length ? h('ol', { class: 'seq' }, order.map((id, i) => {
    const st = stateOf(id);
    return h('li', {},
      h('button', { type: 'button', id: `${prefix}-sel-${id}`, class: 'pick', 'aria-pressed': ui.sel === id ? 'true' : 'false', onclick: () => { ui.sel = id; set(() => {}, true); } },
        h('span', { class: 'no' }, i + 1), h('span', { class: 'name' }, nameOf(id)),
        h('span', { class: `dot ${st}`, role: 'img', 'aria-label': STATE_WORD[st] })),
      locked ? null : h('span', { class: 'moves' },
        iconButton({ id: `${prefix}-up-${id}`, name: 'up', label: `Move up ${noun} ${i + 1}`, disabled: i === 0, onClick: () => move(i, -1) }),
        iconButton({ id: `${prefix}-dn-${id}`, name: 'down', label: `Move down ${noun} ${i + 1}`, disabled: i === order.length - 1, onClick: () => move(i, 1) }),
        iconButton({ id: `${prefix}-rm-${id}`, name: 'remove', label: `Remove ${noun} ${i + 1}`, onClick: () => set((o) => { o.order = o.order.filter((x) => x !== id); }) })));
  })) : h('p', { class: 'empty' }, noun === 'step' ? 'No steps added' : 'No lines added');

  return { pool, list };
}

export function sopStudio({ prefix, work, set, ui, locked, version, status }) {
  const order = (work.order ?? []).filter((id) => C.blocks.some((b) => b.id === id));
  if (!order.includes(ui.sel)) ui.sel = order[0] ?? null;
  const block = (id) => C.blocks.find((b) => b.id === id);
  const { pool, list } = sequence({ prefix, items: C.blocks, order, max: 9, set, ui, locked, noun: 'step', nameOf: (id) => block(id).name, stateOf: (id) => stepState(work, id) });

  let editor = h('p', { class: 'empty' }, 'No step selected');
  if (ui.sel) {
    const b = block(ui.sel);
    const s = work.steps?.[b.id] ?? {};
    const upd = (k, v) => set((o) => { o.steps ??= {}; o.steps[b.id] = { ...o.steps[b.id], [k]: v }; });
    editor = h('div', { class: 'step-editor' },
      h('h3', {}, `Step ${order.indexOf(b.id) + 1}. ${b.name}`),
      h('div', { class: 'grid-2' },
        select({ id: `${prefix}-role-${b.id}`, label: 'Role', options: same(C.roles), value: s.role, disabled: locked, onChange: (v) => upd('role', v) }),
        select({ id: `${prefix}-rec-${b.id}`, label: 'Record', options: same(C.records), value: s.record, disabled: locked, onChange: (v) => upd('record', v) })),
      b.crit ? radios({ id: `${prefix}-crit-${b.id}`, legend: 'Pass criterion', options: shuffled(`crit.${b.id}`, b.crit).map((o) => [o.id, o.t]), value: s.crit, disabled: locked, onChange: (v) => upd('crit', v) }) : null,
      b.fail ? radios({ id: `${prefix}-fail-${b.id}`, legend: 'Failure handling', options: shuffled(`fail.${b.id}`, b.fail).map((o) => [o.id, o.t]), value: s.fail, disabled: locked, onChange: (v) => upd('fail', v) }) : null);
  }

  const fallback = h('section', { class: 'card stack-v' },
    h('h2', {}, 'Outage fallback'),
    C.fallback.map((f) => bank({ id: `${prefix}-fb-${f.id}`, label: f.label, list: f.o, value: work.fallback?.[f.id], disabled: locked, cards: false,
      onChange: (v) => set((o) => { o.fallback = { ...o.fallback, [f.id]: v }; }) })));

  return [
    h('article', { class: 'doc' },
      docHead({ title: 'Order to dispatch', id: 'HW-SOP-ORD-01', version, status, owner: ownerText() }),
      h('div', { class: 'doc-body' }, h('section', { class: 'stack-v' }, h('h3', {}, 'Purpose and scope'), scopeList()))),
    pool,
    h('div', { class: 'builder' },
      h('section', { class: 'card' }, h('h2', {}, 'Procedure steps'), list),
      h('section', { class: 'card' }, editor)),
    fallback
  ];
}

export function sheetBuilder({ prefix, sheet, set, ui, locked, version, status }) {
  const order = (sheet.order ?? []).filter((id) => C.lines.some((l) => l.id === id));
  if (!order.includes(ui.sel)) ui.sel = order[0] ?? null;
  const line = (id) => C.lines.find((l) => l.id === id);
  const { pool, list } = sequence({ prefix, items: C.lines, order, max: 8, set, ui, locked, noun: 'line', nameOf: (id) => line(id).name, stateOf: (id) => lineState(sheet, id) });

  let editor = h('p', { class: 'empty' }, 'No line selected');
  if (ui.sel) {
    const l = line(ui.sel);
    const s = sheet.items?.[l.id] ?? {};
    const upd = (k, v) => set((o) => { o.items ??= {}; o.items[l.id] = { ...o.items[l.id], [k]: v }; });
    editor = h('div', { class: 'step-editor' },
      h('h3', {}, `Line ${order.indexOf(l.id) + 1}. ${l.name}`),
      radios({ id: `${prefix}-ev-${l.id}`, legend: 'Evidence', options: shuffled(`ev.${l.id}`, l.ev).map((o) => [o.id, o.t]), value: s.ev, disabled: locked, onChange: (v) => upd('ev', v) }),
      radios({ id: `${prefix}-fa-${l.id}`, legend: 'Fail action', options: shuffled(`fa.${l.id}`, l.fa).map((o) => [o.id, o.t]), value: s.fa, disabled: locked, onChange: (v) => upd('fa', v) }));
  }

  return [
    h('article', { class: 'doc' },
      docHead({ title: 'Dispatch sheet', id: 'HW-DS-03', version, status, owner: ownerText() }),
      h('div', { class: 'doc-body' }, h('div', { class: 'form-strip' }, h('img', { src: '/assets/img/mark.v1.svg', alt: '', width: 40, height: 40 }), ['Order reference', 'Date', 'Picker', 'Checker'].map((t) => h('span', { class: 'blank' }, t))))),
    pool,
    h('div', { class: 'builder' },
      h('section', { class: 'card' }, h('h2', {}, 'Sheet lines'), list),
      h('section', { class: 'card' }, editor))
  ];
}
