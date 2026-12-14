// Blob storage with conditional writes.
import { getStore } from '@netlify/blobs';

export const ASSESSMENT = 'week17-hearthwell-sop-simulation';
export const store = () => globalThis.__hwStore ?? getStore({ name: ASSESSMENT, consistency: 'strong' });

export async function read(key) {
  const r = await store().getWithMetadata(key, { type: 'json' });
  return r ? { data: r.data, etag: r.etag } : null;
}
export async function create(key, value) {
  const r = await store().setJSON(key, value, { onlyIfNew: true });
  return r?.modified !== false;
}
// Reads the latest record, applies fn, writes only if the record is unchanged.
export async function update(key, fn) {
  for (let i = 0; i < 6; i++) {
    const cur = await read(key);
    if (!cur) return null;
    const out = await fn(structuredClone(cur.data));
    if (out?.keep) return { data: cur.data, result: out.result };
    const r = await store().setJSON(key, out.data, cur.etag ? { onlyIfMatch: cur.etag } : {});
    if (r?.modified !== false) return { data: out.data, result: out.result };
  }
  throw new Error('write conflict');
}
export const put = (key, value) => store().setJSON(key, value);
export const list = async (prefix) => (await store().list({ prefix })).blobs;
