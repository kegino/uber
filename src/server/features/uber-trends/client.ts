import { GOOGLE_TRENDS_BASE } from "./endpoints";

export class GoogleTrendsUpstreamError extends Error {
  status: number;
  body: string;
  constructor(message: string, status: number, body: string) {
    super(message);
    this.name = "GoogleTrendsUpstreamError";
    this.status = status;
    this.body = body;
  }
}

const DEFAULT_HL = "pt-BR";

export function stripGoogleJsonPrefix(text: string): string {
  const trimmed = text.trimStart();
  if (trimmed.startsWith(")]}'")) {
    const nl = trimmed.indexOf("\n");
    return nl === -1 ? trimmed.slice(4) : trimmed.slice(nl + 1);
  }
  return trimmed;
}

export function parseGoogleTrendsJson<T = unknown>(text: string): T {
  return JSON.parse(stripGoogleJsonPrefix(text)) as T;
}

function buildUrl(path: string, params: Record<string, string | number | undefined | null>) {
  const url = new URL(path.startsWith("http") ? path : `${GOOGLE_TRENDS_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}

async function upstreamFetch(url: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      "accept": "application/json,text/plain,*/*",
      "accept-language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
      ...(init?.headers || {}),
    },
  });
  const body = await res.text();
  if (!res.ok) {
    throw new GoogleTrendsUpstreamError(`Google Trends upstream error ${res.status}`, res.status, body.slice(0, 1000));
  }
  return { res, body };
}

export async function trendsGetJson<T = unknown>(path: string, params: Record<string, string | number | undefined | null>) {
  const url = buildUrl(path, params);
  const { body } = await upstreamFetch(url, { method: "GET" });
  return { url, data: parseGoogleTrendsJson<T>(body), raw: body };
}

export async function trendsPostJson<T = unknown>(path: string, params: Record<string, string | number | undefined | null>, body?: BodyInit) {
  const url = buildUrl(path, params);
  const { body: resBody } = await upstreamFetch(url, { method: "POST", body, headers: body ? { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" } : undefined });
  return { url, data: parseGoogleTrendsJson<T>(resBody), raw: resBody };
}

export function normalizeGeo(geo?: string | null) {
  if (!geo) return "";
  const g = geo.trim().toUpperCase();
  return g === "GLOBAL" || g === "WORLD" || g === "ALL" ? "" : g;
}

export function periodToTimeframe(period?: string | null): string {
  const p = (period || "30d").toLowerCase();
  const map: Record<string, string> = {
    "1h": "now 1-H", "4h": "now 4-H", "1d": "now 1-d", "7d": "now 7-d",
    "30d": "today 1-m", "90d": "today 3-m", "12m": "today 12-m", "5y": "today 5-y", "all": "all",
  };
  return map[p] || p;
}

export function resolveHl(hl?: string | null) {
  return hl && hl.trim() ? hl.trim() : DEFAULT_HL;
}

export function resolveTz(tz?: number | string | null) {
  if (tz === undefined || tz === null || tz === "") return 180;
  const n = Number(tz);
  return Number.isFinite(n) ? n : 180;
}
