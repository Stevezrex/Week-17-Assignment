// Fixed seed order pools. Writes record values only. Defect sets go to the server key.
import { products } from './authoring-ref.mjs';

let seed = 1701;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const price = Object.fromEntries(products.map((p) => [p[0], p[2]]));
const codes = products.map((p) => p[0]);

const first = ['Adaeze', 'Chinedu', 'Funmilayo', 'Ibrahim', 'Ngozi', 'Tobi', 'Aisha', 'Emeka', 'Kemi', 'Yusuf', 'Ifeanyi', 'Bukola', 'Segun', 'Hadiza', 'Uche', 'Damilola', 'Obinna', 'Zainab', 'Femi', 'Amara', 'Kunle', 'Halima', 'Chioma', 'Tunde', 'Nneka', 'Sodiq', 'Eniola', 'Efosa', 'Blessing', 'Musa'];
const last = ['Okafor', 'Adewale', 'Balogun', 'Eze', 'Bello', 'Okonkwo', 'Afolabi', 'Danladi', 'Nwachukwu', 'Ogunleye', 'Salako', 'Udoh', 'Alabi', 'Obiora', 'Lawal', 'Ezenwa', 'Ajayi', 'Suleiman', 'Etim', 'Oyelaran', 'Onyeka', 'Adeniyi', 'Ibekwe', 'Yakubu'];
const streets = {
  Ikeja: [['Toyin Street', 'beside the Total station'], ['Awolowo Way', 'opposite the post office'], ['Opebi Road', 'near the pharmacy']],
  Yaba: [['Herbert Macaulay Way', 'by the bus stop'], ['Commercial Avenue', 'opposite the market gate'], ['Tejuosho Street', 'beside the bakery']],
  Surulere: [['Adeniran Ogunsanya Street', 'near the shopping mall'], ['Ogunlana Drive', 'beside the filling station'], ['Masha Road', 'opposite the church']],
  Lekki: [['Fola Osibo Road', 'behind the supermarket'], ['Admiralty Way', 'beside the pharmacy'], ['Chevron Drive', 'by the second gate']],
  'Victoria Island': [['Adeola Odeku Street', 'next to the bank'], ['Akin Adesola Street', 'opposite the hotel']],
  Ajah: [['Addo Road', 'by the primary school'], ['Ado Langbasa Road', 'near the mosque']],
  Gbagada: [['Diya Street', 'beside the clinic'], ['Oworonshoki Road', 'opposite the bus park']],
  Maryland: [['Mobolaji Bank Anthony Way', 'near the mall'], ['Ikorodu Road', 'by the footbridge']]
};
const phone = () => `0${pick(['803', '806', '813', '816', '703', '705', '905', '812'])} ${int(200, 989)} ${int(1000, 9999)}`;
const address = () => {
  const area = pick(Object.keys(streets));
  const [st, mark] = pick(streets[area]);
  return `${int(2, 68)} ${st}, ${area}, ${mark}`;
};
const riders = [['Ahmed Sani', '0809 224 1187'], ['Peter Nwafor', '0802 771 4093'], ['Kola Adisa', '0816 330 2275'], ['John Effiong', '0705 618 9402'], ['Bashir Umar', '0813 459 0061']];

// Working days of November 2026, Monday to Saturday.
const days = [];
for (let d = 2; d <= 28; d++) if (new Date(Date.UTC(2026, 10, d)).getUTCDay() !== 0) days.push(d);
const dayName = (d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.UTC(2026, 10, d)).getUTCDay()];
const clock = (m) => { const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0'); return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'am' : 'pm'}`; };
const stamp = (d, m) => `${dayName(d)} ${d} Nov, ${clock(m)}`;

function timing(dayIndex, opts = {}) {
  let i = dayIndex;
  const payM = opts.payM ?? (rnd() < 0.72 ? int(8 * 60 + 10, 13 * 60 + 20) : int(14 * 60 + 5, 17 * 60 + 40));
  if (i >= days.length - 2) i = days.length - 3;
  const due = payM < 14 * 60 ? i : i + 1;
  const dispatchI = opts.late ? due + 1 : due;
  const dispM = opts.dispM ?? (payM < 14 * 60 && !opts.late ? Math.min(payM + int(60, 220), 17 * 60 + 45) : int(9 * 60, 13 * 60 + 40));
  return { payDay: days[i], payM, dispDay: days[dispatchI], dispM };
}

export function buildPools(widen) {
  const sizes = { Website: 140, WhatsApp: 68, Instagram: 32 };
  const refs = [];
  for (let n = 101; n <= 340; n++) refs.push(n);
  const reserved = new Set([188, ...widen.orders.map((o) => Number(o[0].slice(-4)))]);
  const free = refs.filter((n) => !reserved.has(n));
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }

  // position in pool (1 based) to defect plan
  const plan = {
    WhatsApp: { 1: 'O1', 3: 'O2', 4: 'O3', 6: 'O4' }, Website: { 2: 'O5', 5: 'O6', 7: 'O7' }, Instagram: { 3: 'O8', 6: 'O9' }
  };
  // widen orders sit at pool positions that no policy sample reaches
  const fixed = { WhatsApp: {}, Website: {} };
  let wa = 45, web = 60;
  for (const o of widen.orders) { if (o[1] === 'WhatsApp') fixed.WhatsApp[wa++] = o; else fixed.Website[web++] = o; }

  const defects = {};
  const pools = {};
  const special = {};
  let serial = 40110;
  for (const [ch, size] of Object.entries(sizes)) {
    pools[ch] = [];
    for (let pos = 1; pos <= size; pos++) {
      const id = plan[ch]?.[pos];
      const w = fixed[ch]?.[pos];
      const ref = w ? w[0] : id === 'O4' ? 'HW-2611-0188' : `HW-2611-0${free.pop()}`;
      const name = `${pick(first)} ${pick(last)}`;
      const ph = phone();
      let addr = address();
      let items = [[pick(codes), rnd() < 0.15 ? 2 : 1]];
      if (rnd() < 0.3) { const c = pick(codes); if (c !== items[0][0]) items.push([c, 1]); }
      let dayI = int(0, days.length - 3);
      let t = timing(dayI);
      const defs = [];
      let wayAddr = null, label = null, count = null, noPhoto = false, noCount = false, noCredit = false, regAddr = null;

      if (id === 'O1') { addr = '12B Allen Avenue, Ikeja, opposite First Bank'; wayAddr = '12 Allen Avenue, Ikeja'; regAddr = wayAddr; noPhoto = true; defs.push('Incorrect address', 'Missing handover evidence'); t = timing(2, { payM: 570, dispM: 675 }); }
      if (id === 'O2') { addr = '24 Admiralty Way, Lekki Phase 1'; wayAddr = 'Admiralty Way, Lekki Phase 1'; regAddr = wayAddr; defs.push('Incorrect address'); t = timing(5, { payM: 605, dispM: 760 }); }
      if (id === 'O3') { addr = 'Lekki Phase 1, Admiralty Way, beside the filling station'; wayAddr = 'Lekki Phase 1'; regAddr = wayAddr; defs.push('Incorrect address', 'Late dispatch'); t = timing(8, { payM: 700, late: true, dispM: 925 }); }
      if (id === 'O4') { items = [['HW-KIT-POT6-SS', 1]]; noCredit = true; defs.push('Payment not confirmed before release'); t = timing(7, { payM: 612, dispM: 785 }); }
      if (id === 'O5') { addr = 'Bode Thomas Street, Surulere'; wayAddr = 'Surulere'; regAddr = addr; defs.push('Incorrect address'); t = timing(10, { payM: 540, dispM: 690 }); }
      if (id === 'O6') { items = [['HW-BED-SET6-GRY-Q', 1]]; label = [['HW-BED-SET6-NVY-Q', 1]]; defs.push('Wrong product'); t = timing(12, { payM: 640, dispM: 945 }); }
      if (id === 'O7') { items = [['HW-KIT-POT6-SS', 1]]; label = [['HW-KIT-POT6-NS', 1]]; noPhoto = true; defs.push('Wrong product', 'Missing handover evidence'); t = timing(14, { payM: 515, dispM: 700 }); }
      if (id === 'O8') { addr = 'Block 14, Ikoyi Crescent, Ikeja'; wayAddr = 'Block 4, Ikoyi Crescent, Ikeja'; regAddr = addr; noCount = true; defs.push('Incorrect address', 'Missing handover evidence'); t = timing(16, { payM: 690, dispM: 905 }); }
      if (id === 'O9') { items = [['HW-HOM-CSH2-LIN', 2]]; count = 1; defs.push('Wrong quantity'); t = timing(18, { payM: 560, dispM: 730 }); }

      let total = items.reduce((s, [c, q]) => s + price[c] * q, 0);
      if (id === 'O4') total = 38500;
      if (w) {
        total = w[3];
        const m = w[2].match(/(\d+) Nov, (\d+):(\d+) (am|pm)/);
        const dm = ((+m[2] % 12) + (m[4] === 'pm' ? 12 : 0)) * 60 + +m[3];
        const d = +m[1];
        t = { payDay: d, payM: Math.max(8 * 60 + 5, dm - 55), dispDay: d, dispM: dm };
        const one = { 18500: [['HW-STO-BSK3-NAT', 1], ['HW-HOM-CND-AMB', 1]], 26000: [['HW-BED-SET6-GRY-Q', 1]], 38500: [['HW-KIT-POT6-SS', 1]], 14500: [['HW-STO-BSK3-NAT', 1]], 31500: [['HW-KIT-LID4-GL', 1], ['HW-KIT-DIN12-CRM', 1]], 52000: [['HW-BED-SET6-GRY-Q', 2]], 18900: [['HW-LGT-LMP1-BRS', 1]], 9000: [['HW-HOM-CSH2-LIN', 1]] };
        items = one[w[3]];
        if (w[3] === 31500) total = 32000;
        total = w[3];
      }

      const units = items.reduce((s, [, q]) => s + q, 0);
      const up = name.toUpperCase().split(' ');
      const payStamp = stamp(t.payDay, t.payM);
      const money = `₦${total.toLocaleString('en-NG')}`;
      const card = ch === 'Website';
      let evidence = card ? [`Checkout report: Paid ${money}`, payStamp] : [`Bank app: credit ${money}, TRF ${up[0][0]} ${up[1]} ${ref}`, payStamp];
      if (noCredit) evidence = ['Bank app: no credit found for this reference', 'Payment screenshot attached to the order'];
      const waybill = `ML-${serial++}`;
      const rider = pick(riders);
      const handover = [`Waybill ${waybill}`, `Rider ${rider[0]}, ${rider[1]}`, `Collected ${stamp(t.dispDay, t.dispM)}`];
      if (!noCount) handover.push(`Parcel count 1, items ${count ?? units}`);
      if (!noPhoto) handover.push(`Photo IMG_${int(2100, 8900)}, sealed and labelled`);
      pools[ch].push({
        ref, ch, name, items, total,
        pick: items.map(([c, q]) => `${c} x${q}`),
        label: (label ?? items).map(([c, q]) => `${c} x${q}`),
        ordered: units, counted: count ?? units,
        msg: [name, addr, ph], way: [name, wayAddr ?? addr, ph],
        regPay: 'Paid', evidence, payAt: noCredit ? `Marked Paid in the register ${payStamp}` : `Payment confirmed ${payStamp}`,
        waybill, handover, dispatched: `Dispatched ${stamp(t.dispDay, t.dispM)}`
      });
      if (defs.length) {
        defects[ref] = defs;
        special[id] = { ref, name, msg: addr, reg: regAddr ?? addr, way: wayAddr ?? addr, released: stamp(t.dispDay, t.dispM), code: items[0][0], units, checker: pick(['Sani Bello', 'Amaka Nwosu']), date: `${t.dispDay} Nov 2026` };
      }
    }
  }
  return { pools, defects, special };
}
