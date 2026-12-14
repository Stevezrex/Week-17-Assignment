// Draws the isometric icon set and parcel scenes in the brand palette.
import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const C30 = Math.cos(Math.PI / 6);

const P = {
  teal: ['#57AEB2', '#0E5A60', '#2A8A8F'], deep: ['#2A8A8F', '#082F33', '#0B3F44'], brass: ['#F0C873', '#C48A25', '#D9A441'],
  clay: ['#D9806A', '#8F3D2A', '#B5533C'], paper: ['#FFFDF8', '#D6CCBA', '#EAE3D5'], kraft: ['#E3BE8A', '#B38454', '#CDA06C'],
  green: ['#4FB583', '#14583A', '#1E7A4F'], red: ['#D9715F', '#7E2A1E', '#A63A2B'], grey: ['#C9D2D3', '#6B7A7D', '#97A5A8']
};

class Scene {
  constructor() { this.out = []; this.min = [1e9, 1e9]; this.max = [-1e9, -1e9]; this.defs = new Map(); }
  pt(x, y, z = 0) { return [(x - y) * C30, (x + y) * 0.5 - z]; }
  see([X, Y]) { this.min = [Math.min(this.min[0], X), Math.min(this.min[1], Y)]; this.max = [Math.max(this.max[0], X), Math.max(this.max[1], Y)]; }
  grad(a, b) { const id = `g${a.slice(1)}${b.slice(1)}`; this.defs.set(id, `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`); return `url(#${id})`; }
  poly(points, fill, extra = '') { const q = points.map((p) => this.pt(...p)); q.forEach((p) => this.see(p)); this.out.push(`<path d="M${q.map((p) => p.map((n) => n.toFixed(2)).join(' ')).join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width=".6" stroke-linejoin="round"${extra}/>`); return this; }
  line(points, stroke, w = 2) { const q = points.map((p) => this.pt(...p)); q.forEach((p) => this.see(p)); this.out.push(`<path d="M${q.map((p) => p.map((n) => n.toFixed(2)).join(' ')).join('L')}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`); return this; }
  box(x, y, z, w, d, h, c) {
    const [t, l, r] = P[c];
    this.poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], this.grad(r, l));
    this.poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], this.grad(l, l));
    this.poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], this.grad(t, r));
    return this;
  }
  cyl(x, y, z, rad, h, c, topFill) {
    const [t, l, r] = P[c];
    const [X, Yb] = this.pt(x, y, z), Yt = Yb - h, rx = rad * 1.2247, ry = rad * 0.7071;
    this.see([X - rx, Yt - ry]); this.see([X + rx, Yb + ry]);
    this.out.push(`<path d="M${X - rx} ${Yb}A${rx} ${ry} 0 0 0 ${X + rx} ${Yb}L${X + rx} ${Yt}A${rx} ${ry} 0 0 1 ${X - rx} ${Yt}Z" fill="${this.grad(r, l)}"/><ellipse cx="${X}" cy="${Yt}" rx="${rx}" ry="${ry}" fill="${topFill ?? this.grad(t, r)}"/>`);
    return this;
  }
  disc(x, y, z, rad, fill) { const [X, Y] = this.pt(x, y, z); const rx = rad * 1.2247, ry = rad * 0.7071; this.see([X - rx, Y - ry]); this.see([X + rx, Y + ry]); this.out.push(`<ellipse cx="${X}" cy="${Y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`); return this; }
  flat(x, y, z, rx, ry, fill, extra = '') { const [X, Y] = this.pt(x, y, z); this.see([X - rx, Y - ry]); this.see([X + rx, Y + ry]); this.out.push(`<ellipse cx="${X}" cy="${Y}" rx="${rx}" ry="${ry}" fill="${fill}"${extra}/>`); return this; }
  raw(s, pts = []) { pts.forEach((p) => this.see(p)); this.out.push(s); return this; }
  svg(pad = 8, square = true, shadow = true) {
    let [x0, y0] = this.min, [x1, y1] = this.max;
    const sh = shadow ? `<ellipse cx="${(x0 + x1) / 2}" cy="${y1 - (y1 - y0) * 0.04}" rx="${(x1 - x0) * 0.52}" ry="${(y1 - y0) * 0.1}" fill="#0B3F44" opacity=".12"/>` : '';
    if (shadow) y1 += (y1 - y0) * 0.07;
    let w = x1 - x0, h = y1 - y0;
    if (square) { const s = Math.max(w, h); x0 -= (s - w) / 2; y0 -= (s - h) / 2; w = h = s; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(x0 - pad).toFixed(1)} ${(y0 - pad).toFixed(1)} ${(w + 2 * pad).toFixed(1)} ${(h + 2 * pad).toFixed(1)}"><defs>${[...this.defs.values()].join('')}</defs>${sh}${this.out.join('')}</svg>`;
  }
}
const S = () => new Scene();
const top = (s, x0, y0, x1, y1, z, fill) => s.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], fill);
const lf = (s, x0, x1, y, z0, z1, fill) => s.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], fill);
const rf = (s, x, y0, y1, z0, z1, fill) => s.poly([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], fill);
const rows = (s, x0, x1, ys, z, fill = '#97A5A8') => ys.forEach((y) => top(s, x0, y, x1, y + 4, z, fill));

const icons = {
  envelope() { const s = S().box(0, 0, 0, 64, 44, 8, 'paper'); s.poly([[0, 0, 8], [64, 0, 8], [32, 27, 8]], '#F0C873'); s.line([[0, 44, 8], [24, 20, 8]], '#D6CCBA', 1.5).line([[64, 44, 8], [40, 20, 8]], '#D6CCBA', 1.5); s.disc(32, 24, 9, 6, '#B5533C'); return s; },
  page() { const s = S().box(0, 0, 0, 46, 60, 5, 'paper'); top(s, 8, 8, 30, 14, 5, '#0E5A60'); rows(s, 8, 38, [21, 29, 37, 45], 5); s.poly([[46, 46, 5.2], [32, 60, 5.2], [32, 46, 9]], '#D9A441'); return s; },
  clipboard() { const s = S().box(0, 0, 0, 50, 64, 6, 'kraft').box(5, 8, 6, 40, 51, 2, 'paper').box(15, 1, 6, 20, 10, 6, 'grey'); [18, 29, 40].forEach((y) => { top(s, 10, y, 17, y + 7, 8, '#0E5A60'); top(s, 21, y + 2, 39, y + 5, 8, '#97A5A8'); }); return s; },
  tools() { const s = S().box(0, 0, 0, 68, 34, 30, 'teal').box(0, 0, 30, 68, 34, 6, 'deep'); lf(s, 0, 68, 34, 20, 24, '#082F33'); lf(s, 12, 20, 34, 14, 28, '#D9A441'); lf(s, 48, 56, 34, 14, 28, '#D9A441'); s.box(16, 14, 36, 6, 6, 14, 'brass').box(46, 14, 36, 6, 6, 14, 'brass').box(16, 14, 48, 36, 6, 6, 'brass'); return s; },
  cardbox() { const s = S().box(0, 0, 0, 52, 52, 4, 'deep'); [[8, 'brass'], [20, 'paper'], [32, 'paper']].forEach(([y, c], i) => { s.box(5, y, 4, 42, 4, 34, c); s.box(10 + i * 11, y, 38, 12, 4, 6, c); }); s.box(0, 46, 4, 52, 6, 20, 'teal').box(46, 0, 4, 6, 46, 20, 'teal'); lf(s, 16, 36, 52, 10, 18, '#F7F4EE'); return s; },
  magnifier() { const s = S().box(0, 0, 0, 50, 60, 4, 'paper'); rows(s, 7, 42, [10, 19, 28, 37, 46], 4); s.box(44, 44, 4, 30, 8, 8, 'deep'); s.disc(30, 36, 14, 22, '#0E5A60'); s.disc(30, 36, 15, 16, '#CFEAEC'); s.disc(26, 32, 15.5, 6, '#FFFFFF'); return s; },
  bars() { const s = S().box(0, 0, 0, 70, 26, 5, 'paper'); [[6, 46, 'teal'], [22, 32, 'teal'], [38, 20, 'brass'], [54, 11, 'clay']].forEach(([x, h, c]) => s.box(x, 7, 5, 11, 12, h, c)); return s; },
  trend() { const s = S().box(0, 0, 0, 70, 26, 5, 'paper'); [[6, 12], [22, 22], [38, 34], [54, 48]].forEach(([x, h], i) => s.box(x, 7, 5, 11, 12, h, i === 3 ? 'green' : 'teal')); s.line([[8, 20, 27], [28, 20, 37], [44, 20, 50], [62, 20, 68]], '#D9A441', 4); return s; },
  books() { const s = S().box(0, 0, 0, 60, 44, 12, 'teal').box(4, 2, 12, 56, 40, 11, 'clay').box(2, 4, 23, 52, 36, 10, 'brass'); [[60, 0], [60, 12], [54, 23]].forEach(([x, z], i) => rf(s, x, 6 + i * 2, 38 - i * 2, z + 3, z + 8, '#FFFDF8')); return s; },
  check() { const s = S(); s.raw('<ellipse cx="0" cy="7" rx="34" ry="31" fill="#14583A"/><ellipse cx="0" cy="0" rx="34" ry="31" fill="#1E7A4F"/><ellipse cx="-4" cy="-6" rx="25" ry="21" fill="#4FB583" opacity=".35"/><path d="M-16 0L-4 12L18 -11" fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>', [[-34, -31], [34, 38]]); return s; },
  warning() { const s = S(); s.poly([[0, 52, 0], [52, 0, 0], [52, 0, 12], [0, 52, 12]], '#C48A25'); s.raw('<path d="M-46 14L0 -62L46 14Q50 22 40 22L-40 22Q-50 22 -46 14Z" fill="#D9A441"/><path d="M-4 -34h8l-2 30h-4z" fill="#082F33"/><circle cx="0" cy="8" r="5" fill="#082F33"/>', [[-48, -62], [48, 24]]); return s; },
  stop() { const s = S(); const o = [[-18, -44], [18, -44], [44, -18], [44, 18], [18, 44], [-18, 44], [-44, 18], [-44, -18]]; const d = (dx, dy) => 'M' + o.map(([x, y]) => `${x + dx} ${y + dy}`).join('L') + 'Z'; s.raw(`<path d="${d(5, 5)}" fill="#7E2A1E"/><path d="${d(0, 0)}" fill="#A63A2B"/><rect x="-26" y="-8" width="52" height="16" rx="3" fill="#F7F4EE"/>`, [[-46, -46], [50, 50]]); return s; },
  package() { const s = S().box(0, 0, 0, 48, 48, 36, 'kraft'); top(s, 19, 0, 29, 48, 36, '#0E5A60'); lf(s, 19, 29, 48, 14, 36, '#0E5A60'); lf(s, 5, 17, 48, 6, 16, '#FFFDF8'); return s; },
  card() { const s = S().box(0, 0, 0, 68, 44, 6, 'teal'); top(s, 0, 7, 68, 15, 6, '#082F33'); top(s, 8, 24, 22, 34, 6, '#D9A441'); top(s, 30, 30, 58, 34, 6, '#CFEAEC'); return s; },
  bank() { const s = S().box(0, 0, 0, 56, 40, 6, 'grey'); [6, 20, 34, 46].forEach((x) => s.box(x, 28, 6, 7, 7, 30, 'paper')); s.box(46, 6, 6, 7, 7, 30, 'paper').box(0, 0, 36, 56, 40, 6, 'teal'); s.poly([[0, 40, 42], [56, 40, 42], [28, 20, 60]], '#0E5A60'); s.poly([[56, 40, 42], [56, 0, 42], [28, 20, 60]], '#082F33'); s.poly([[0, 0, 42], [56, 0, 42], [28, 20, 60]], '#2A8A8F'); s.poly([[0, 40, 42], [56, 40, 42], [28, 20, 60]], '#0E5A60'); return s; },
  truck() { const s = S().box(0, 0, 8, 48, 30, 34, 'paper').box(50, 0, 8, 22, 30, 26, 'teal'); rf(s, 72, 4, 26, 20, 31, '#CFEAEC'); lf(s, 54, 68, 30, 20, 31, '#CFEAEC'); lf(s, 6, 40, 30, 18, 26, '#D9A441'); [10, 36, 62].forEach((x) => { s.flat(x, 31, 8, 8, 9, '#082F33').flat(x, 31, 8, 3, 3.5, '#C9D2D3'); }); return s; },
  lock() { const s = S(); s.raw('<path d="M-17 -28V-42Q-17 -62 3 -62T23 -42V-28" fill="none" stroke="#97A5A8" stroke-width="10" stroke-linecap="round"/>', [[-24, -68], [30, -28]]); s.box(0, 0, 0, 40, 26, 36, 'brass'); lf(s, 17, 23, 26, 8, 22, '#082F33'); s.flat(20, 26, 22, 5, 6, '#082F33'); return s; },
  label() { const s = S(); s.poly([[0, 14, 0], [14, 0, 0], [66, 0, 0], [66, 40, 0], [14, 40, 0], [0, 26, 0]], '#C48A25'); s.poly([[0, 14, 6], [14, 0, 6], [66, 0, 6], [66, 40, 6], [14, 40, 6], [0, 26, 6]], '#F0C873'); s.disc(12, 20, 6.5, 4, '#082F33'); rows(s, 24, 56, [10, 18, 26], 6, '#0E5A60'); return s; },
  receipt() { const s = S().box(0, 0, 0, 36, 66, 3, 'paper'); rows(s, 6, 30, [8, 16, 24, 32], 3); top(s, 6, 44, 30, 52, 3, '#0E5A60'); for (let x = 0; x < 36; x += 9) s.poly([[x, 66, 3], [x + 4.5, 72, 3], [x + 9, 66, 3]], '#FFFDF8'); return s; },
  scale() { const s = S().box(18, 18, 0, 28, 28, 6, 'deep').box(29, 29, 6, 6, 6, 52, 'brass').box(2, 30, 56, 62, 4, 4, 'brass'); s.line([[6, 32, 56], [6, 32, 34]], '#97A5A8', 1.5).line([[60, 32, 56], [60, 32, 34]], '#97A5A8', 1.5); s.cyl(6, 32, 30, 11, 4, 'teal').cyl(60, 32, 30, 11, 4, 'teal'); return s; },
  calendar() { const s = S().box(0, 0, 0, 58, 54, 8, 'paper'); top(s, 0, 0, 58, 14, 8.2, '#B5533C'); [20, 31, 42].forEach((y, r) => [7, 19, 31, 43].forEach((x, c) => top(s, x, y, x + 8, y + 7, 8.2, r === 1 && c === 2 ? '#0E5A60' : '#C9D2D3'))); s.box(13, -2, 8, 5, 10, 6, 'grey').box(39, -2, 8, 5, 10, 6, 'grey'); return s; },
  phone() { const s = S().box(0, 0, 0, 34, 62, 8, 'deep'); top(s, 3, 6, 31, 54, 8.2, '#CFEAEC'); top(s, 7, 12, 25, 18, 8.4, '#FFFFFF'); top(s, 11, 22, 28, 28, 8.4, '#1E7A4F'); s.disc(17, 58, 8.4, 2, '#97A5A8'); return s; },
  memo() { const s = S().box(0, 0, 0, 48, 58, 6, 'paper'); top(s, 0, 0, 48, 10, 6.2, '#D9A441'); rows(s, 7, 40, [18, 27, 36, 45], 6.2); s.box(52, 8, 0, 8, 46, 8, 'teal'); s.poly([[52, 54, 8], [60, 54, 8], [56, 64, 4]], '#0B3F44'); return s; },
  pot() { const s = S().box(-40, -4, 24, 14, 8, 5, 'deep').cyl(0, 0, 0, 28, 30, 'teal').box(26, -4, 24, 14, 8, 5, 'deep').cyl(0, 0, 32, 29, 4, 'grey').cyl(0, 0, 36, 7, 7, 'brass'); return s; },
  plates() { const s = S().cyl(0, 0, 0, 34, 5, 'paper').cyl(0, 0, 8, 34, 5, 'paper').cyl(0, 0, 16, 34, 5, 'paper'); s.disc(0, 0, 21.2, 24, '#EAE3D5').disc(0, 0, 21.4, 16, '#FFFDF8').disc(0, 0, 21.6, 5, '#D9A441'); return s; },
  bed() { const s = S().box(0, 0, 0, 8, 52, 38, 'kraft').box(8, 0, 6, 66, 52, 10, 'kraft').box(8, 0, 16, 66, 52, 9, 'paper').box(32, -1, 25, 43, 54, 5, 'teal').box(11, 6, 25, 16, 18, 7, 'paper').box(11, 28, 25, 16, 18, 7, 'paper'); return s; },
  basket() { const s = S().cyl(0, 0, 0, 28, 32, 'kraft', '#8E6A43'); [8, 18, 26].forEach((z) => s.raw(`<path d="M-34.3 ${-z}A34.3 19.8 0 0 0 34.3 ${-z}" fill="none" stroke="#F7F4EE" stroke-width="2" opacity=".55"/>`)); s.box(-14, -8, 28, 16, 16, 12, 'teal').box(2, -4, 28, 12, 12, 18, 'brass'); s.raw('<path d="M-34 -32Q0 -92 34 -32" fill="none" stroke="#B38454" stroke-width="6" stroke-linecap="round"/>', [[-36, -66]]); return s; },
  couch() { const s = S().box(0, 0, 0, 68, 14, 36, 'teal').box(0, 14, 0, 10, 28, 24, 'teal').box(10, 14, 6, 48, 28, 10, 'paper').box(58, 14, 0, 10, 28, 24, 'teal').box(14, 14, 16, 14, 8, 14, 'brass').box(40, 14, 16, 14, 8, 14, 'clay'); return s; },
  lamp() { const s = S().cyl(0, 0, 0, 16, 5, 'brass').cyl(0, 0, 5, 3, 36, 'brass'); s.raw('<path d="M-30 -38L-17 -68H17L30 -38Q0 -22 -30 -38Z" fill="#F0C873"/><ellipse cx="0" cy="-68" rx="17" ry="6" fill="#FFF3D6"/><path d="M0 -68L17 -68L30 -38Q18 -31 6 -31Z" fill="#D9A441"/>', [[-32, -76], [32, -28]]); return s; },
  candle() { const s = S().cyl(0, 0, 0, 20, 36, 'clay', '#F0C873'); s.line([[0, 0, 36], [0, 0, 45]], '#082F33', 2.5); s.raw('<path d="M0 -66Q11 -51 6 -45Q0 -39 -6 -45Q-11 -51 0 -66Z" fill="#D9A441"/><path d="M0 -56Q5 -49 3 -46Q0 -43 -3 -46Q-5 -49 0 -56Z" fill="#FFF3D6"/>', [[-12, -68]]); return s; },
  cart() { const s = S(); s.flat(14, 26, 2, 6, 7, '#082F33').flat(48, 26, 2, 6, 7, '#082F33'); s.box(6, 2, 10, 50, 26, 22, 'teal'); [16, 28, 40].forEach((x) => lf(s, x, x + 4, 28, 14, 28, '#57AEB2')); s.line([[6, 15, 30], [-8, 15, 42], [-16, 15, 42]], '#D9A441', 5); s.box(16, 6, 32, 18, 16, 12, 'kraft'); return s; },
  house() { const s = S().box(0, 0, 0, 44, 44, 30, 'paper'); lf(s, 14, 28, 44, 0, 20, '#0E5A60'); rf(s, 44, 14, 30, 12, 24, '#CFEAEC'); s.poly([[0, 0, 30], [44, 0, 30], [44, 22, 48], [0, 22, 48]], '#C48A25'); s.poly([[0, 44, 30], [44, 44, 30], [44, 22, 48], [0, 22, 48]], '#D9A441'); s.poly([[44, 0, 30], [44, 44, 30], [44, 22, 48]], '#EAE3D5'); return s; }
};

fs.mkdirSync(root + 'public/assets/icons', { recursive: true });
for (const [name, fn] of Object.entries(icons)) fs.writeFileSync(`${root}public/assets/icons/${name}.v1.svg`, fn().svg(4));

// Parcel scenes
function parcel(s, x, y, z, w, d, h, clayTape) {
  s.box(x, y, z, w, d, h, 'kraft');
  const t = clayTape ? '#B5533C' : '#0E5A60', side = clayTape ? '#8F3D2A' : '#0B3F44';
  top(s, x + w * 0.42, y, x + w * 0.56, y + d, z + h, t);
  lf(s, x + w * 0.42, x + w * 0.56, y + d, z + h * 0.55, z + h, side);
  lf(s, x + w * 0.07, x + w * 0.37, y + d, z + h * 0.18, z + h * 0.52, '#FFFDF8');
  [0.42, 0.34, 0.26].forEach((v) => lf(s, x + w * 0.11, x + w * 0.31, y + d, z + h * v, z + h * v + 2, '#97A5A8'));
}
const glow = (s, cx, cy, r) => s.raw(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#F0C873" opacity=".28"/>`, [[cx - r, cy - r], [cx + r, cy + r]]);
{
  const s = S();
  glow(s, 14, -6, 118);
  parcel(s, 0, 0, 0, 92, 80, 64);
  parcel(s, 100, 18, 0, 62, 58, 46);
  parcel(s, 18, 12, 64, 54, 50, 36, true);
  fs.writeFileSync(root + 'public/assets/img/parcels.v1.svg', s.svg(10, false));
}
{
  const s = S();
  glow(s, 0, -14, 96);
  parcel(s, 0, 0, 0, 84, 76, 58, false);
  s.raw('<circle cx="70" cy="-48" r="27" fill="#0E5A60" stroke="#F7F4EE" stroke-width="4"/><path d="M58 -48l9 9 16-18" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', [[40, -78], [100, -20]]);
  fs.writeFileSync(root + 'public/assets/img/parcel-done.v1.svg', s.svg(10, false));
}
// Background lattice, one isometric tile
const lattice = (stroke) => `<svg xmlns="http://www.w3.org/2000/svg" width="83" height="48" viewBox="0 0 83 48"><path d="M0 0L41.5 24L83 0M0 48L41.5 24L83 48M41.5 24V48M0 0V48M83 0V48" fill="none" stroke="${stroke}" stroke-width="1"/></svg>`;
fs.writeFileSync(root + 'public/assets/img/lattice.v1.svg', lattice('#0E5A60" stroke-opacity=".07'));
fs.writeFileSync(root + 'public/assets/img/lattice-dark.v1.svg', lattice('#F0C873" stroke-opacity=".06'));
console.log('icons', Object.keys(icons).length);

// Dispatch desk and stationery cupboard
{
  const s = S();
  // floor
  s.poly([[-20, -30, 0], [250, -30, 0], [250, 130, 0], [-20, 130, 0]], '#EAE3D5');
  // cupboard with open shelf and a wrapped ream
  s.box(170, 0, 0, 60, 42, 8, 'deep');
  s.box(170, 0, 8, 60, 6, 106, 'teal');
  s.box(170, 6, 8, 5, 36, 106, 'teal');
  s.box(175, 6, 58, 50, 36, 4, 'grey');
  s.box(182, 12, 62, 34, 26, 20, 'paper');
  top(s, 196, 12, 204, 38, 82, '#D9A441');
  lf(s, 196, 204, 38, 62, 82, '#C48A25');
  s.box(225, 6, 8, 5, 36, 106, 'teal');
  s.box(170, 0, 114, 60, 42, 6, 'deep');
  // desk
  [[4, 6], [132, 6], [4, 66], [132, 66]].forEach(([x, y]) => s.box(x, y, 0, 8, 8, 44, 'deep'));
  s.box(0, 0, 44, 146, 80, 8, 'kraft');
  // scale
  s.box(92, 10, 52, 42, 38, 10, 'grey').box(96, 14, 62, 34, 30, 3, 'paper');
  s.box(100, 44, 52, 26, 8, 14, 'deep');
  lf(s, 104, 122, 52, 56, 63, '#CFEAEC');
  // pad of forms
  s.box(22, 24, 52, 38, 48, 7, 'paper');
  top(s, 22, 24, 60, 31, 59, '#0E5A60');
  [36, 43, 50, 57, 64].forEach((y) => top(s, 27, y, 55, y + 2.4, 59, '#97A5A8'));
  // pen and parcel
  s.box(68, 34, 52, 4, 30, 4, 'clay');
  parcel(s, 100, 56, 52, 30, 20, 18, false);
  fs.writeFileSync(root + 'public/assets/img/desk.v1.svg', s.svg(8, false, false));
}
