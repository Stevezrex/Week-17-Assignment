// Can a person with no knowledge find the key from the shape of the options?
import K from '../netlify/lib/keys.mjs';

const tok = (s) => new Set(String(s).toLowerCase().match(/[a-z0-9%.]+/g) ?? []);
const jac = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
const skip = /^(s1\.outScope|s5\.reasons|s5\.checks|s6\.contain|s7\.actions|s5\.size)$/;
let n = 0, consensus = 0, longest = 0, shortest = 0, chance = 0;
const long = [], short = [], wide = [], leak = [];
for (const [name, g] of Object.entries(K.groups)) {
  const o = Object.entries(g.meta);
  if (skip.test(name) || o.length !== 4 || g.key.length !== 1 || !o[0][1].t) continue;
  n++; chance += 0.25;
  const T = o.map(([, m]) => tok(m.t));
  const score = T.map((a, i) => T.reduce((s, b, j) => (i === j ? s : s + jac(a, b)), 0));
  const top = score.reduce((best, v) => Math.max(best, v), 0);
  const winners = score.map((v, i) => [v, i]).filter(([v]) => top - v < 1e-9).map(([, i]) => i);
  const ki = o.findIndex(([id]) => id === g.key[0]);
  if (winners.includes(ki)) { consensus += 1 / winners.length; if (winners.length === 1) leak.push(name); }
  const len = o.map(([, m]) => m.t.length);
  if (len[ki] === Math.max(...len) && len.filter((x) => x === len[ki]).length === 1) { longest++; long.push(name); }
  if (len[ki] === Math.min(...len) && len.filter((x) => x === len[ki]).length === 1) { shortest++; short.push(name); }
  const sentence = Math.min(...len) > 30;
  if (sentence && (Math.max(...len) - Math.min(...len)) / Math.max(...len) > 0.28) wide.push(`${name} ${len.join('/')}`);
}
const pct = (x) => `${Math.round((x / n) * 100)}%`;
console.log(`groups ${n} | word overlap solver ${consensus.toFixed(1)} (${pct(consensus)}, chance 25%) | key strictly longest ${pct(longest)} | strictly shortest ${pct(shortest)}`);
console.log('unique overlap winners that are keys:', leak.join(' '));
console.log('uneven lengths:', wide.length, wide.join(' | '));
const ok = consensus / n <= 0.34 && (longest + shortest) / n <= 0.34;
console.log(ok ? 'PASS' : 'FAIL');
if (!ok) process.exitCode = 1;
