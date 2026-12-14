// Builds answer sets from the server key, for tests only.
import K from '../netlify/lib/keys.mjs';
import C from '../netlify/lib/content.mjs';

const kid = (g) => K.groups[g].key[0];
const bid = (a) => Object.entries(K.blocks).find(([, b]) => b.a === a)[0];
const lid = (a) => Object.entries(K.lines).find(([, l]) => l.a === a)[0];
const byClass = (c) => Object.entries(K.groups['s7.actions'].meta).find(([, m]) => m.cls === c)[0];

export { bid, lid, kid, byClass };

export function perfect() {
  const order = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9'].map(bid);
  const steps = Object.fromEntries(order.map((id) => {
    const b = K.blocks[id];
    const s = { role: b.role, record: b.record };
    if (K.groups[`crit.${id}`]) { s.crit = kid(`crit.${id}`); s.fail = kid(`fail.${id}`); }
    return [id, s];
  }));
  const lorder = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'].map(lid);
  const items = Object.fromEntries(lorder.map((id) => [id, { ev: kid(`ev.${id}`), fa: kid(`fa.${id}`) }]));
  const fallback = Object.fromEntries(C.fallback.map((f) => [f.id, kid(`fb.${f.id}`)]));
  const s2 = { order, steps, fallback };
  const s3 = {
    order: lorder, items,
    matrix: Object.fromEntries(Object.entries(K.matrix).map(([r, [approver, evidence, alternate]]) => [r, { approver, evidence, alternate }])),
    lanes: { ...K.lanes }, comp: kid('s3.comp')
  };
  const f = (g) => kid(g);
  return {
    s1: { owner: f('s1.owner'), trigger: f('s1.trigger'), end: f('s1.end'), outScope: K.groups['s1.outScope'].key, srcName: f('s1.srcName'), srcPay: f('s1.srcPay'), srcCode: f('s1.srcCode'), practices: { ...K.practices } },
    s2, s3,
    s4: { work: structuredClone(s2), sheet: structuredClone(s3), findings: {}, sub: { version: f('s4.version'), status: f('s4.status'), approver: f('s4.approver') } },
    s5: { population: f('s5.population'), unit: f('s5.unit'), frame: f('s5.frame'), coverage: f('s5.coverage'), method: f('s5.method'), size: Object.entries(K.groups['s5.size'].meta).find(([, m]) => m.t === '30')[0], alloc: { Website: 14, WhatsApp: 8, Instagram: 8 }, reasons: K.groups['s5.reasons'].key, frequency: f('s5.frequency'), checks: K.groups['s5.checks'].key, checker: f('s5.checker'), record: f('s5.record'), trigger: f('s5.trigger') },
    s6: {
      results: {}, basis: f('s6.basis'), trigger: 'Website, WhatsApp and Instagram',
      errorLog: Object.fromEntries(Object.entries(K.errKey).map(([c, [type, grade]]) => [c, { type, grade }])),
      contain: K.groups['s6.contain'].key, widen: [...K.widen], correction: f('s6.correction'), verification: f('s6.verification'), notification: f('s6.notification')
    },
    s7: {
      pareto: 'Incorrect address',
      fishbone: Object.fromEntries(Object.entries(K.causes).map(([id, k]) => [id, { branch: k.br[0], evidence: k.ev }])),
      chain: [0, 1, 2, 3].map((i) => ({ statement: kid(`rung.${i}`), label: 'Fact' })),
      actions: Object.entries(K.groups['s7.actions'].meta).filter(([, m]) => m.cls === 'strong' || m.cls === 'control').map(([id, m]) => ({ id, owner: m.owner, due: kid('s7.due'), check: kid('s7.check') }))
    },
    s8: Object.fromEntries(['basis', 'result', 'monitoring', 'crit', 'ev', 'fa', 'who', 'history', 'version', 'status', 'approver'].map((k) => [k, kid(`s8.${k}`)]))
  };
}

// Marks every sampled record from the server key.
export function inspect(sample) {
  return Object.fromEntries(sample.map((o) => [o.ref, K.defects[o.ref] ? { d: 'defect', cats: K.defects[o.ref] } : { d: 'none', cats: [] }]));
}
