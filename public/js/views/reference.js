import { h, icon, table, glyph } from '../lib/dom.js';
import { C, money } from '../lib/util.js';
import { mail } from './common.js';

let last = 'brief';

export const initials = (name) => name.split(' ').map((w) => w[0]).slice(0, 2).join('');

function people() {
  return h('ul', { class: 'people' }, C.people.map(([name, role]) => h('li', {}, h('span', { class: 'avatar', 'aria-hidden': 'true' }, initials(name)), h('div', {}, h('strong', {}, name), h('div', { class: 'muted' }, role)))));
}

function website() {
  const site = C.site;
  const co = C.company;
  const product = (code) => C.products.find((p) => p[0] === code);
  const to = (id) => () => document.getElementById(id)?.scrollIntoView({ block: 'start' });
  const cat = ['site-rooms', 'site-popular'];
  return h('div', { class: 'site' },
    h('div', { class: 'promise' }, site.promise),
    h('header', { class: 'site-head' },
      h('img', { class: 'site-logo', src: '/assets/img/logo-light.v1.svg', alt: co.legal }),
      h('ul', { class: 'site-nav' }, site.nav.map((n) => h('li', {}, n))),
      h('span', { class: 'site-search', 'aria-hidden': 'true' }, 'Search'),
      h('span', { class: 'site-cart' }, icon('cart', 34), h('span', { class: 'sr' }, 'Cart'))),
    h('section', { class: 'hero' },
      h('div', {},
        h('p', { class: 'eyebrow' }, site.eyebrow),
        h('h1', {}, site.headline),
        site.copy.map((p) => h('p', {}, p)),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn btn-primary', onclick: to(cat[1]) }, 'Shop kitchen'),
          h('button', { type: 'button', class: 'btn site-second', onclick: to(cat[1]) }, 'Shop bedding')),
        h('dl', { class: 'facts' }, site.facts.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b))))),
      h('img', { class: 'hero-art', src: '/assets/img/parcels.v1.svg', alt: 'Three sealed parcels' })),
    h('section', { class: 'site-section', id: 'site-rooms' }, h('h2', {}, 'Shop by room'),
      h('ul', { class: 'rooms' }, site.rooms.map(([t, i]) => h('li', {}, icon(i, 72), h('span', {}, t))))),
    h('section', { class: 'site-section', id: 'site-popular' }, h('h2', {}, 'Popular this month'),
      h('ul', { class: 'products' }, site.popular.map(([code, chips]) => {
        const [, name, price, art] = product(code);
        return h('li', {}, h('div', { class: 'shot' }, icon(art, 96)), h('span', { class: 'mono' }, code), h('h3', {}, name),
          h('div', { class: 'variants' }, chips.map((c) => h('span', { class: 'chip' }, c))), h('p', { class: 'price' }, money(price)));
      }))),
    h('section', { class: 'strip' }, site.strip.map(([t, text, i]) => h('div', {}, icon(i, 52), h('h3', {}, t), h('p', {}, text)))),
    h('section', { class: 'site-section about' }, h('h2', {}, 'A family business from Ikeja'),
      site.about.map((p) => h('p', {}, p)),
      h('ul', { class: 'people' }, site.team.map(([name, role, short]) => h('li', {}, h('span', { class: 'avatar large', 'aria-hidden': 'true' }, short), h('div', {}, h('strong', {}, name), h('div', { class: 'muted' }, role)))))),
    h('footer', { class: 'site-foot' },
      h('img', { class: 'site-logo', src: '/assets/img/logo-dark.v1.svg', alt: co.legal }),
      h('div', {}, h('h3', {}, 'Shop'), h('ul', {}, site.nav.map((n) => h('li', {}, n)))),
      h('div', {}, h('h3', {}, 'Help'), h('ul', {}, ['Delivery', 'Returns and damage', 'Payment', 'Contact us'].map((n) => h('li', {}, n)))),
      h('div', {}, h('h3', {}, 'Contact'), h('ul', {}, h('li', {}, co.phone), h('li', {}, `WhatsApp ${co.whatsapp}`), h('li', {}, co.email), h('li', {}, co.hours))),
      h('p', { class: 'legal' }, `${co.legal}. ${co.rc}. Registered office: ${co.address}.`)));
}

function body(doc) {
  const out = [h('h2', {}, doc.title)];
  const grid = (t) => table({ head: t.head, rows: t.rows, mono: t.mono });
  if (doc.blocks) for (const b of doc.blocks) out.push(b.p ? h('p', {}, b.p) : b.h ? h('h3', {}, b.h) : people());
  if (doc.table) out.push(grid(doc.table));
  if (doc.tables) out.push(...doc.tables.map(grid));
  if (doc.after) out.push(...[doc.after].flat().map((p) => h('p', {}, p)));
  if (doc.mail) out.push(mail(doc.mail));
  if (doc.site) return [h('h2', { class: 'sr' }, doc.title), website()];
  return out;
}

export function openReference(first) {
  if (document.getElementById('ref-dialog')) return;
  const pane = h('div', { class: 'ref-doc', id: 'ref-pane', role: 'tabpanel', tabindex: '0' });
  const buttons = C.refDocs.map((d) => h('button', { type: 'button', role: 'tab', id: `ref-${d.id}`, 'aria-controls': 'ref-pane', onclick: () => show(d.id),
    onkeydown: (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const i = C.refDocs.findIndex((x) => x.id === d.id);
      const next = C.refDocs[(i + step + C.refDocs.length) % C.refDocs.length].id;
      show(next);
      document.getElementById(`ref-${next}`).focus();
    } }, icon(d.icon, 26), h('span', {}, d.title)));
  const pick = h('select', { id: 'ref-pick', onchange: (e) => show(e.target.value) }, C.refDocs.map((d) => h('option', { value: d.id }, d.title)));
  function show(id) {
    last = id;
    const doc = C.refDocs.find((d) => d.id === id) ?? C.refDocs[0];
    pane.replaceChildren(...body(doc));
    pane.scrollTop = 0;
    for (const b of buttons) { const on = b.id === `ref-${doc.id}`; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }
    pane.setAttribute('aria-labelledby', `ref-${doc.id}`);
    pick.value = doc.id;
  }
  const d = h('dialog', { class: 'panel', id: 'ref-dialog', 'aria-labelledby': 'ref-title' },
    h('div', { class: 'panel-head' }, icon('books', 32), h('h2', { id: 'ref-title' }, 'Reference Centre'),
      h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'Close Reference Centre', onclick: () => d.close() }, glyph('close'))),
    h('div', { class: 'ref' }, h('div', { class: 'ref-pick' }, h('label', { class: 'sr', for: 'ref-pick' }, 'Document'), pick),
      h('div', { class: 'ref-nav', role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': 'Documents' }, buttons), pane));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  show(first ?? last);
  d.showModal();
  document.getElementById(`ref-${last}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
