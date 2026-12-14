// Walk through engine for Stage 4. Server only.
import K from './keys.mjs';
import C from './content.mjs';

const byAlias = Object.fromEntries(Object.entries(K.blocks).map(([id, b]) => [b.a, id]));
const lineAlias = Object.fromEntries(Object.entries(K.lines).map(([id, l]) => [id, l.a]));
const pub = Object.fromEntries(C.blocks.map((b) => [b.id, b]));
const pubLine = Object.fromEntries(C.lines.map((l) => [l.id, l]));
const textOf = (list, id) => list?.find((o) => o.id === id)?.t ?? '';
const meta = (group, id) => (id ? K.groups[group]?.meta[id] : undefined);

const CHAIN = { F1: ['B2', 'B7'], F2: ['B6', 'B7'], F3: ['B8'], F4: ['B4'], F5: ['B5'], F6: ['B3'] };
const CASE_FAILS = { c1: ['F1', 'F2', 'F3'], c2: ['F4', 'F5'], c3: ['F6'] };
const FACT = {
  F1: 'The phone number in the register ends 4271. The confirmation message ends 4217.',
  F2: 'The item label reads HW-KIT-POT6-NS. The picking list reads HW-KIT-POT6-SS.',
  F3: 'There is no photo of the sealed parcel.',
  F4: 'The stock list shows one grey set. The order is for two.',
  F5: 'One grey set is available. The customer wrote that any colour will do, and a register note reads “customer ok with navy”. There is no approval record.',
  F6: 'PB-0001 has a payment screenshot and the bank app shows no credit. PB-0002 has a message and nothing else.'
};

export const accept = (f, extra = []) => {
  const pairs = { 1: 5, 5: 1, 2: 4, 4: 2, 3: 7, 7: 3 };
  const set = new Set([f, ...extra]);
  if (f === 3 || f === 7 || f === 2 || f === 4) set.add(pairs[f]);
  return [...set];
};

function runCase(cid, sop) {
  const lines = [];
  const events = [];
  const problems = new Map(); // unit -> problem
  const flags = {};
  const open = new Set(CASE_FAILS[cid]);
  const through = {}; // failure -> unit that let it through
  const fixedAt = {};
  let stopped = null;
  let seq = 0;
  const add = (head, sub, text) => { const id = `${cid}.${++seq}`; lines.push({ id, head, sub, text }); return id; };
  const flag = (unit, lineId, acc, fails = []) => {
    const p = problems.get(unit) ?? { case: cid, unit, anchors: [lineId], accept: new Set() };
    acc.forEach((a) => p.accept.add(a));
    problems.set(unit, p);
    fails.forEach((F) => { through[F] = unit; });
  };

  if (cid === 'c3') fallbackLines(sop.fallback ?? {}, add, flag, flags, () => { stopped = 'Keying in'; });

  const order = (sop.order ?? []).filter((id) => K.blocks[id]);
  const pos = Object.fromEntries(order.map((id, i) => [K.blocks[id].a, i]));
  const done = new Set();

  order.forEach((bid, i) => {
    const B = K.blocks[bid];
    const P = pub[bid];
    const s = sop.steps?.[bid] ?? {};
    const n = i + 1;
    const head = `Step ${n}. ${B.name}`;
    const sub = `${s.role || 'No role set'} · ${s.record || 'No record set'}`;
    const unit = B.a;
    if (stopped) { add(head, sub, 'Not reached.'); return; }

    const role = s.role || null;
    const record = s.record || null;
    const crit = P.crit ? textOf(P.crit, s.crit) : '';
    const cm = P.crit ? meta(`crit.${bid}`, s.crit) : undefined;
    const normal = () => {
      const who = role ?? 'Ifeoma';
      const used = record ? `${who} used the ${record.toLowerCase() === 'bank app and checkout report' ? 'bank app and checkout report' : record.toLowerCase()}` : `The step names no record. ${who} went ahead`;
      if (!P.crit) return `${used} and completed the step.`;
      return crit ? `${used}. Checked: ${crit}. Recorded as met.` : `${used}. No pass criterion is written. The order moved on.`;
    };

    if (!role) { const l = add(head, sub, 'The step names no role. Ifeoma had nobody to give it to and stopped.'); flag(unit, l, accept(2)); stopped = n; return; }
    if (B.role && role !== B.role) {
      if (B.a === 'B7' && role === 'Stock Assistant') {
        const l = add(head, sub, 'The Stock Assistant who picked the order looked it over, saw nothing to change and recorded a pass.');
        const live = [...open].filter((F) => CHAIN[F].includes('B7'));
        flag(unit, l, accept(7, [2, 4]), live); done.add(B.a); return;
      }
      const l = add(head, sub, role === 'Order Operations Assistant' ? 'The SOP gives this step to Ifeoma. She started it and could not complete it. The order did not move.' : `Ifeoma took the step to the ${role}. It came back not done. The order did not move.`);
      flag(unit, l, accept(2)); stopped = n; return;
    }
    if (B.a === 'B7' && pos.B6 > i) { const l = add(head, sub, 'The step came up before any item had been picked. There was no parcel on the desk.'); flag(unit, l, accept(4, [5, 6])); stopped = n; return; }
    if (B.a === 'B8' && pos.B7 > i) { const l = add(head, sub, 'The step came up before the parcel had been through the desk. There was nothing to give the rider.'); flag(unit, l, accept(4, [5, 6])); stopped = n; return; }

    const wrongRecord = B.record && record !== B.record;
    if (B.a === 'B7' && wrongRecord) { const l = add(head, sub, `The step names the ${record ? record.toLowerCase() : 'check form but no record'} for the check. The checker found no form of that kind to complete. The parcel stayed on the desk.`); flag(unit, l, accept(1)); stopped = n; return; }

    const early = [];
    if (B.a === 'B6' && pos.B3 > i) early.push('The item was picked. Payment had not yet been looked at.');
    if (B.a === 'B6' && cid === 'c2' && pos.B5 > i) early.push('The picking was done before any approval request existed.');

    const here = [...open].filter((F) => CHAIN[F].includes(B.a));
    const caught = here.filter((F) => !wrongRecord && cm?.d?.includes(F));
    const missed = here.filter((F) => !caught.includes(F));

    if (!caught.length) {
      const l = add(head, sub, [...early, normal()].join(' '));
      if (early.length) flag(unit, l, [6]);
      if (missed.length) flag(unit, l, accept(wrongRecord ? 7 : cm?.f ?? 3), missed);
      done.add(B.a); return;
    }

    const fm = meta(`fail.${bid}`, s.fail);
    const facts = caught.map((F) => FACT[F]).join(' ');
    if (!fm) { const l = add(head, sub, `${facts} The step gives no instruction for this. Ifeoma stopped.`); flag(unit, l, accept(4), caught); stopped = n; return; }
    const happened = caught.map((F) => fm.n?.[F]).filter(Boolean).join(' ');
    const l = add(head, sub, [...early, facts, `The step says: ${textOf(P.fail, s.fail)}.`, happened].join(' '));
    if (early.length) flag(unit, l, [6]);
    if (missed.length) flag(unit, l, accept(cm?.f ?? 3), missed);
    if (fm.release && B.a === 'B7') flags.f12Released = true;
    if (fm.release && B.a === 'B3') flags.unpaid = true;
    if (fm.o === 'done' || fm.o === 'latent') {
      caught.forEach((F) => { open.delete(F); fixedAt[F] = B.a; });
    } else {
      flag(unit, l, accept(fm.f), caught);
      if (fm.o === 'stopped') stopped = n;
    }
    done.add(B.a);
  });

  const state = { open, fixedAt, stopped };
  if (!stopped) escapes(cid, state, through, problems, events, flags);
  return { lines, events, problems: [...problems.values()].map((p) => ({ ...p, accept: [...p.accept] })), flags, state };
}

function escapes(cid, state, through, problems, events, flags) {
  const open = new Set(state.open);
  const say = (fails, text) => {
    const id = `${cid}.e${events.length + 1}`;
    events.push({ id, text });
    for (const F of fails) {
      const unit = through[F];
      if (unit && problems.has(unit)) { problems.get(unit).anchors.push(id); continue; }
      const u = `absent:${F}`;
      problems.set(u, { case: cid, unit: u, fail: F, anchors: [id], accept: new Set(accept(F === 'F3' ? 5 : 7)) });
    }
  };
  if (open.has('F1') && open.has('F2')) say(['F1', 'F2'], 'The rider could not reach the customer on the number given. The parcel came back and held the nonstick pot set.');
  else if (open.has('F1')) say(['F1'], 'The rider could not reach the customer on the number given. The parcel came back to the warehouse.');
  else if (open.has('F2')) say(['F2'], 'The customer received the nonstick pot set and has asked for the stainless one.');
  if (open.has('F3')) say(['F3'], 'The order was closed. There is no photo of the parcel on file.');
  if (cid === 'c2') {
    if (open.has('F5') && open.has('F4')) say(['F4', 'F5'], 'One grey set was on the shelf. A grey set and a navy set left together. No approval record exists.');
    else if (open.has('F5')) { say(['F5'], 'A navy set was packed and left the warehouse. No approval record exists.'); }
    else if (open.has('F4')) {
      if (state.fixedAt.F5) say(['F4'], 'No step compared the order with the stock list. The shortage first surfaced when a substitute was already being discussed.');
      else say(['F4'], 'The picking list asked for two grey sets. One was on the shelf. The order was still on the desk at close.');
    }
  }
  if (open.has('F6')) { say(['F6'], 'PB-0001 and PB-0002 left with the rider. The bank app shows no credit for either.'); flags.unpaid = true; }
  if (open.has('F3')) flags.f3Escaped = true;
  if (open.has('F5')) flags.f5Escaped = true;
}

function fallbackLines(fb, add, flag, flags, stop) {
  const say = {
    book: (t) => /^Paper order book with references/.test(t) ? 'Both orders went into the paper order book as PB-0001 and PB-0002.' : /^Paper/.test(t) ? 'Both orders went into the book with the time against each. On Friday one of them had been keyed twice and nobody could tell which entry was which.' : 'Both orders went into a spreadsheet on her laptop. The laptop went home with her. On Friday one order could not be found.',
    pay: (t) => /^Unconfirmed until the Finance/.test(t) ? 'Both entries read Unconfirmed.' : /^Unconfirmed until the customer/.test(t) ? 'PB-0001 was marked paid when the screenshot was in hand and was passed for picking.' : 'Both entries read Provisionally paid and were passed for picking.',
    key: (t) => /^Order Operations Assistant, within one/.test(t) ? 'The register returned at 3:40 pm. Both entries were keyed on Friday morning.' : /^Order Operations Assistant/.test(t) ? 'She keyed both entries on Saturday. Friday’s dispatch list had been drawn without them.' : 'The book was left for Ngozi to key. She was away from the warehouse. By Saturday neither order was in the register.',
    rec: (t) => /^Operations Manager compares the book with the register/.test(t) ? 'Ngozi compared the book with the register and signed.' : /^Operations Manager/.test(t) ? 'Ngozi compared the book with the dispatch sheets and signed. PB-0002 had no dispatch sheet yet.' : /with the register/.test(t) ? 'The assistant who keyed the entries compared them with the book and signed. PB-0002 appears in the register twice.' : 'The assistant who keyed the entries compared the book with the dispatch sheets and signed. PB-0002 had no dispatch sheet yet.'
  };
  let halted = false;
  for (const f of C.fallback) {
    const head = `Outage step. ${f.label}`;
    if (halted) { add(head, '', 'Not reached.'); continue; }
    const t = textOf(f.o, fb[f.id]);
    const m = meta(`fb.${f.id}`, fb[f.id]);
    if (!m) { const l = add(head, '', 'The SOP gives no instruction here. Ifeoma wrote the order on a loose sheet and carried on.'); flag(`fb:${f.id}`, l, accept(4, [1, 5])); continue; }
    const l = add(head, 'SOP: ' + t, say[f.id](t));
    if (!m.k) {
      flag(`fb:${f.id}`, l, accept(m.f, f.id === 'pay' ? [2] : []));
      if (m.release) flags.unpaid = true;
      if (m.o === 'stopped') { halted = true; stop(); }
    }
  }
}

function records(cid, r) {
  const { open, fixedAt, stopped } = r.state;
  const where = stopped ? (typeof stopped === 'number' ? `On hold at step ${stopped}` : 'On hold') : 'Run ended';
  if (cid === 'c1') {
    const reg = fixedAt.F1 === 'B2' ? '0803 561 4217' : '0803 561 4271';
    const way = fixedAt.F1 ? '0803 561 4217' : '0803 561 4271';
    return [['Confirmation message phone', '0803 561 4217'], ['Order register phone', reg], ['Waybill phone', way], ['Picking list code', 'HW-KIT-POT6-SS'], ['Pot set label in the parcel', open.has('F2') ? 'HW-KIT-POT6-NS' : 'HW-KIT-POT6-SS'], ['Parcel photo on file', open.has('F3') ? 'None' : 'IMG_4127'], ['Order position', where]];
  }
  if (cid === 'c2') {
    const approved = fixedAt.F5 ? 'Completed, Ngozi Eze, 19 October' : 'None';
    return [['Ordered', '2 x HW-BED-SET6-GRY-Q'], ['Stock list', 'Grey 1, navy 4'], ['Approval record', approved], ['Order position', where]];
  }
  return [['PB-0001 evidence', 'Screenshot received 11:20 am'], ['PB-0001 bank credit', 'Shown 4:00 pm'], ['PB-0002 evidence', 'Message reading “paid”'], ['PB-0002 bank credit', 'Shown 5:00 pm'], ['Order position', where]];
}

function sheetRun(checklist) {
  const lines = [];
  const problems = [];
  let seq = 0;
  const order = (checklist?.order ?? []).filter((id) => K.lines[id]);
  const present = new Set();
  const WHAT = { F1: 'Waybill phone ends 4271.', F2: 'One item label reads HW-KIT-POT6-NS.', F3: 'The handover entry has no photo.' };
  order.forEach((lid, i) => {
    const L = K.lines[lid];
    const P = pubLine[lid];
    const s = checklist.items?.[lid] ?? {};
    const id = `sh.${++seq}`;
    const ev = textOf(P.ev, s.ev);
    const em = meta(`ev.${lid}`, s.ev);
    const fm = meta(`fa.${lid}`, s.fa);
    const checked = ev ? `Checked: ${ev}.` : 'No evidence is written for this line.';
    let text = `${checked} Marked Pass.`;
    if (L.fault) {
      present.add(L.fault);
      if (!em?.d) problems.push({ case: 'sheet', unit: L.a, anchors: [id], accept: accept(em?.f ?? 3) });
      else if (!fm) { text = `${checked} ${WHAT[L.fault]} Marked Fail. No action is written for the line.`; problems.push({ case: 'sheet', unit: L.a, anchors: [id], accept: accept(4) }); }
      else {
        text = `${checked} ${WHAT[L.fault]} Marked Fail. The sheet says: ${textOf(P.fa, s.fa)}. ${fm.n}`;
        if (!fm.k) problems.push({ case: 'sheet', unit: L.a, anchors: [id], accept: accept(fm.f, [5]) });
      }
    }
    lines.push({ id, head: `Line ${i + 1}. ${L.name}`, sub: '', text });
  });
  const sign = `sh.${++seq}`;
  lines.push({ id: sign, head: 'Signature', sub: '', text: 'The checker signed the sheet at the last line.' });
  if (['F1', 'F2', 'F3'].some((F) => !present.has(F))) problems.push({ case: 'sheet', unit: 'omitted', anchors: [sign], accept: [5, 1, 7, 3] });
  const facts = [['Picked by', 'Chioma Obi'], ['Checked by', 'Sani Bello'], ['Bank app', 'Credit ₦46,000, TRF with HW-2610-0412'], ['Picking list', 'HW-KIT-POT6-SS x1, HW-KIT-LID4-GL x1'], ['Item labels in parcel', 'HW-KIT-POT6-NS, HW-KIT-LID4-GL'], ['Bay labels', 'HW-KIT-POT6-SS, HW-KIT-LID4-GL'], ['Parcel', 'Sealed, no damage'], ['Confirmation message phone', '0803 561 4217'], ['Order register and waybill phone', '0803 561 4271'], ['Name and address', 'Same on message, register and waybill'], ['Handover entry', 'Waybill number, rider name and phone, plate, time, count 1. No photo attached']];
  return { lines, problems, facts };
}

export function runEngine(sop, checklist) {
  const sheets = [];
  const problems = [];
  const completed = {};
  const flags = {};
  const units = {};
  for (const tc of C.testCases) {
    const r = runCase(tc.id, sop ?? {});
    sheets.push({ id: tc.id, title: tc.title, meta: tc.meta, file: tc.file, lines: r.lines, events: r.events, records: records(tc.id, r) });
    problems.push(...r.problems);
    completed[tc.id] = r.problems.length === 0 && !r.state.stopped && (sop?.order?.length ?? 0) > 0;
    Object.assign(flags, r.flags);
    units[tc.id] = (sop?.order ?? []).filter((id, i) => K.blocks[id] && !r.lines.some((l) => l.text === 'Not reached.' && l.head === `Step ${i + 1}. ${K.blocks[id].name}`)).map((id) => K.blocks[id].a);
  }
  const sh = sheetRun(checklist ?? {});
  sheets.push({ id: 'sheet', title: 'Dispatch sheet HW-DS-03, desk run', meta: ['Parcel for HW-2610-0412 as it reached the dispatch desk'], file: [], facts: sh.facts, lines: sh.lines, events: [], records: [] });
  problems.push(...sh.problems);
  units.sheet = (checklist?.order ?? []).filter((id) => K.lines[id]).map((id) => lineAlias[id]);
  return { sheets, problems, completed, flags, units };
}

export { byAlias };
