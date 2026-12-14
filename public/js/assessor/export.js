
const pad = (n) => String(n).padStart(2, '0');
export function when(value) {
  if (!value) return '';
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function statusText(a) {
  if (a.status === 'open') return `Open, stage ${a.stage} of 8`;
  if (a.source === 'assessor') return 'Closed by assessor';
  return a.source === 'logout' ? 'Submitted at log out' : 'Submitted';
}

const HEAD = ['Name', 'Email', 'Attempt', 'Status', 'Submission time', 'Score out of 120', 'Result', 'Checkpoint', 'Critical failures'];

function fields({ learner, attempt: a }) {
  const open = a.status === 'open';
  return [learner.name, learner.emails.join('; '), String(a.n),
    open ? 'Open, not submitted' : statusText(a),
    open ? '' : when(a.submittedAt),
    open ? '' : String(a.score),
    open ? 'Draft' : a.result,
    open ? '' : a.checkpoint ? 'Met' : 'Not met',
    open ? '' : a.criticalFailures.join('; ') || 'None'];
}

function grouped(rows) {
  const groups = new Map();
  for (const r of rows) {
    if (!groups.has(r.learner.id)) groups.set(r.learner.id, { learner: r.learner, rows: [] });
    groups.get(r.learner.id).rows.push(r);
  }
  const out = [...groups.values()].sort((a, b) => a.learner.name.localeCompare(b.learner.name));
  for (const g of out) g.rows.sort((a, b) => a.attempt.n - b.attempt.n);
  return out;
}

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const csvCell = (v) => {
  const t = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};

function csv(rows) {
  const head = [...HEAD, ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `Stage ${n} marks`)];
  const body = grouped(rows).flatMap((g) => g.rows).map((r) => [...fields(r), ...Array.from({ length: 8 }, (_, i) => (r.attempt.status === 'open' || !r.attempt.stages ? '' : String(r.attempt.stages[i])))]);
  return new Blob(['﻿' + [head, ...body].map((line) => line.map(csvCell).join(',')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
}

const xml = (v) => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const para = (text, style, extra = '') => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${extra}</w:pPr><w:r><w:t xml:space="preserve">${xml(text)}</w:t></w:r></w:p>`;
const WIDTHS = [900, 2100, 1900, 1100, 1100, 1300, 6438];
const cellXml = (text, w, head) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="E9E3D6"/>' : ''}</w:tcPr>${String(text).split('\n').map((line) => para(line, head ? 'TableHead' : 'TableText')).join('')}</w:tc>`;
const rowXml = (cells, head) => `<w:tr><w:trPr><w:cantSplit/>${head ? '<w:tblHeader/>' : ''}</w:trPr>${cells.map((c, i) => cellXml(c, WIDTHS[i], head)).join('')}</w:tr>`;
const tableRow = (r) => { const f = fields(r); return [f[2], f[3], f[4], f[5], f[6], f[7], f[8].split('; ').join('\n')]; };
const COLUMNS = ['Attempt', 'Status', 'Submission time', 'Score out of 120', 'Result', 'Checkpoint', 'Critical failures'];

function documentXml(rows) {
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="8A8F91"/>`).join('');
  const body = grouped(rows).map((g) => [
    para(g.learner.name, 'Heading2'),
    para(g.learner.emails.join(', ')),
    `<w:tbl><w:tblPr><w:tblW w:w="${WIDTHS.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>`,
    `<w:tblGrid>${WIDTHS.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`,
    rowXml(COLUMNS, true), g.rows.map((r) => rowXml(tableRow(r), false)).join(''), '</w:tbl>'
  ].join('')).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${para('Hearthwell Operations: attempt records', 'Heading1')}${para(`Exported ${when(new Date())}`)}${body}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}

const style = (id, name, size, extra = '', pPr = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}<w:pPr>${pPr}</w:pPr><w:rPr>${extra}<w:sz w:val="${size}"/></w:rPr></w:style>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:lang w:val="en-NG"/></w:rPr></w:rPrDefault></w:docDefaults>${
  style('Normal', 'Normal', 20, '', '<w:spacing w:after="100"/>').replace('w:styleId="Normal"', 'w:default="1" w:styleId="Normal"')}${
  style('Heading1', 'heading 1', 32, '<w:b/><w:color w:val="0B3F44"/>', '<w:keepNext/><w:spacing w:after="60"/><w:outlineLvl w:val="0"/>')}${
  style('Heading2', 'heading 2', 24, '<w:b/><w:color w:val="0B3F44"/>', '<w:keepNext/><w:spacing w:before="240" w:after="40"/><w:outlineLvl w:val="1"/>')}${
  style('TableText', 'Table Text', 18, '', '<w:spacing w:before="30" w:after="30"/>')}${
  style('TableHead', 'Table Head', 18, '<w:b/>', '<w:spacing w:before="30" w:after="30"/>')}</w:styles>`;
const FOOTER = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:t xml:space="preserve">Page </w:t></w:r><w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>`;
const TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`;
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const rels = (list) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target]) => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${target}"/>`).join('')}</Relationships>`;

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (bytes) => { let c = 0xFFFFFFFF; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

function zip(files) {
  const enc = new TextEncoder();
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const parts = [], central = [];
  let offset = 0;
  const header = (size, fill) => { const view = new DataView(new ArrayBuffer(size)); fill(view); return new Uint8Array(view.buffer); };
  for (const [name, text] of files) {
    const n = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const local = header(30, (v) => {
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true);
      v.setUint16(10, time, true); v.setUint16(12, date, true); v.setUint32(14, crc, true);
      v.setUint32(18, data.length, true); v.setUint32(22, data.length, true); v.setUint16(26, n.length, true);
    });
    central.push(header(46, (v) => {
      v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint16(6, 20, true); v.setUint16(8, 0x0800, true);
      v.setUint16(12, time, true); v.setUint16(14, date, true); v.setUint32(16, crc, true);
      v.setUint32(20, data.length, true); v.setUint32(24, data.length, true); v.setUint16(28, n.length, true);
      v.setUint32(42, offset, true);
    }), n);
    parts.push(local, n, data);
    offset += local.length + n.length + data.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0);
  const end = header(22, (v) => {
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true);
    v.setUint32(12, size, true); v.setUint32(16, offset, true);
  });
  return new Blob([...parts, ...central, end], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

const docx = (rows) => zip([
  ['[Content_Types].xml', TYPES],
  ['_rels/.rels', rels([['rId1', 'officeDocument', 'word/document.xml']])],
  ['word/_rels/document.xml.rels', rels([['rId1', 'styles', 'styles.xml'], ['rId2', 'footer', 'footer1.xml']])],
  ['word/document.xml', documentXml(rows)],
  ['word/styles.xml', STYLES],
  ['word/footer1.xml', FOOTER]
]);

const loaded = new Map();
function script(src) {
  if (!loaded.has(src)) {
    loaded.set(src, new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = resolve;
      el.onerror = () => { loaded.delete(src); el.remove(); reject(new Error(`could not load ${src}`)); };
      document.head.append(el);
    }));
  }
  return loaded.get(src);
}
async function base64(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`could not load ${url}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}

async function pdf(rows) {
  await script('/vendor/jspdf-4.2.1.umd.min.js');
  await script('/vendor/jspdf-autotable-5.0.9.min.js');
  const [regular, bold] = await Promise.all([base64('/vendor/fonts/dejavu-sans.v1.ttf'), base64('/vendor/fonts/dejavu-sans-bold.v1.ttf')]);
  const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.addFileToVFS('r.ttf', regular);
  doc.addFont('r.ttf', 'record', 'normal');
  doc.addFileToVFS('b.ttf', bold);
  doc.addFont('b.ttf', 'record', 'bold');
  const M = 14, width = doc.internal.pageSize.getWidth(), height = doc.internal.pageSize.getHeight();
  doc.setFont('record', 'bold').setFontSize(15).setTextColor(11, 63, 68).text('Hearthwell Operations: attempt records', M, 17);
  doc.setFont('record', 'normal').setFontSize(9).setTextColor(60, 70, 72).text(`Exported ${when(new Date())}`, M, 23);
  let y = 32;
  for (const g of grouped(rows)) {
    if (y > height - 40) { doc.addPage(); y = 18; }
    doc.setFont('record', 'bold').setFontSize(11).setTextColor(11, 63, 68).text(g.learner.name, M, y);
    doc.setFont('record', 'normal').setFontSize(9).setTextColor(60, 70, 72);
    const mail = doc.splitTextToSize(g.learner.emails.join(', '), width - 2 * M);
    doc.text(mail, M, y + 5);
    window.autoTable(doc, {
      startY: y + 5 + mail.length * 4,
      margin: { left: M, right: M, bottom: 16 },
      head: [COLUMNS],
      body: g.rows.map(tableRow),
      theme: 'grid',
      rowPageBreak: 'avoid',
      styles: { font: 'record', fontSize: 8.5, cellPadding: 1.8, lineColor: [138, 143, 145], lineWidth: 0.2, textColor: [31, 42, 46], valign: 'top' },
      headStyles: { fillColor: [233, 227, 214], textColor: [31, 42, 46], fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 38 }, 2: { cellWidth: 34 }, 3: { cellWidth: 21 }, 4: { cellWidth: 19 }, 5: { cellWidth: 24 } }
    });
    y = doc.lastAutoTable.finalY + 11;
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('record', 'normal').setFontSize(8).setTextColor(74, 87, 91).text(`Page ${i} of ${pages}`, width - M, height - 7, { align: 'right' });
  }
  return doc.output('blob');
}

export async function exportRecords(format, rows, label) {
  const slug = label.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'records';
  const day = when(new Date()).slice(0, 10);
  const name = `hearthwell-week17-${slug}-${day}.${format}`;
  const blob = format === 'csv' ? csv(rows) : format === 'docx' ? docx(rows) : await pdf(rows);
  save(blob, name);
  return name;
}
