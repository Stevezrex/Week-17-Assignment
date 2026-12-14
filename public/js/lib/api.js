export class ApiError extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status; }
  get offline() { return this.code === 'offline'; }
}

export async function api(path, body) {
  let res;
  try {
    res = await fetch(`/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body ?? {}) });
  } catch { throw new ApiError('offline', 0); }
  let data = null;
  try { data = await res.json(); } catch { }
  if (!res.ok || !data) {
    if (!data?.error && (res.status >= 500 || res.ok)) throw new ApiError('offline', res.status);
    throw new ApiError(data?.error ?? 'server', res.status);
  }
  return data;
}
