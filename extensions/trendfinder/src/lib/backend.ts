import { loadSettings } from './settings';

export function getBackendConfig() {
  const s = loadSettings();
  const base = (s.backendUrl || '').replace(/\/+$/, '');
  return { enabled: !!s.useBackend && !!base, base, apiKey: s.backendApiKey || '' };
}

export async function backendGet<T = any>(path: string, params: Record<string, string | number | undefined | null> = {}): Promise<T> {
  const { base, apiKey } = getBackendConfig();
  const url = new URL(base + path);
  for (const [k,v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), {
    headers: apiKey ? { 'x-uber-key': apiKey } : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data && (data.error || data.message)) || `Backend HTTP ${res.status}`);
  return data as T;
}

export async function backendPost<T = any>(path: string, body: any): Promise<T> {
  const { base, apiKey } = getBackendConfig();
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(apiKey ? { 'x-uber-key': apiKey } : {}) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data && (data.error || data.message)) || `Backend HTTP ${res.status}`);
  return data as T;
}
