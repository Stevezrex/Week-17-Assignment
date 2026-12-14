export const CHANNELS = ['Website', 'WhatsApp', 'Instagram'];

export function drawSample(plan, pools, methodText, sizeText) {
  const alloc = CHANNELS.map((c) => Math.max(0, Math.floor(Number(plan?.alloc?.[c]) || 0)));
  const total = alloc.reduce((a, b) => a + b, 0);
  const size = Number(sizeText) || 30;
  let take = alloc;
  if (methodText !== 'Stratified by channel' || total === 0 || total > 60) {
    const all = CHANNELS.reduce((a, c) => a + pools[c].length, 0);
    take = CHANNELS.map((c) => Math.round((size * pools[c].length) / all));
  }
  const rows = CHANNELS.flatMap((c, i) => pools[c].slice(0, take[i]));
  return rows.slice().sort((a, b) => a.ref.localeCompare(b.ref));
}
