export class ApiError extends Error { status: number; constructor(m: string, s: number) { super(m); this.status = s; } }
export async function api<T>(url: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(url, { method, cache: 'no-store', signal, body: body === undefined ? undefined : isForm ? body : JSON.stringify(body), headers: body && !isForm ? { 'content-type': 'application/json' } : undefined })
    .catch(() => { throw new ApiError('Ο server δεν απαντά. Τρέχει το npm run dev;', 0); });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error ?? `Σφάλμα ${res.status}`, res.status);
  return json as T;
}
