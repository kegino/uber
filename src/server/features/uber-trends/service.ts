import { GoogleTrendsUpstreamError, normalizeGeo, periodToTimeframe, resolveHl, resolveTz, trendsGetJson, trendsPostJson } from "./client";
import { GOOGLE_TRENDS_ENDPOINTS } from "./endpoints";

export type TrendsQuery = {
  keywords: string[];
  geo?: string;
  period?: string;
  hl?: string;
  tz?: number | string;
  category?: number | string;
  property?: string;
};

type Widget = { id?: string; token?: string; request?: Record<string, unknown>; title?: string };

function normalizeKeywords(input: string[] | string | undefined): string[] {
  const raw = Array.isArray(input) ? input : typeof input === "string" ? input.split(",") : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of raw) {
    const v = String(k || "").trim();
    const key = v.toLowerCase();
    if (!v || seen.has(key)) continue;
    seen.add(key);
    out.push(v);
    if (out.length >= 5) break;
  }
  return out;
}

async function explore(q: TrendsQuery) {
  const keywords = normalizeKeywords(q.keywords);
  if (!keywords.length) throw new Error("At least one keyword is required");
  const geo = normalizeGeo(q.geo);
  const time = periodToTimeframe(q.period);
  const hl = resolveHl(q.hl);
  const tz = resolveTz(q.tz);
  const reqObj = {
    comparisonItem: keywords.map((keyword) => ({ keyword, geo, time })),
    category: q.category ?? 0,
    property: q.property ?? "",
  };
  const params = { hl, tz, req: JSON.stringify(reqObj) };
  const explore = await trendsPostJson<{ widgets?: Widget[] }>("/api/explore", params);
  return { keywords, geo, time, hl, tz, reqObj, widgets: (explore.data.widgets || []) as Widget[], explore };
}

async function fetchWidget(widget: Widget, hl: string, tz: number) {
  if (!widget.token || !widget.request) throw new Error("Widget missing token/request");
  const params = { hl, tz, req: JSON.stringify(widget.request), token: widget.token };
  const path = widget.id === "TIMESERIES" ? "/api/widgetdata/multiline"
    : widget.id === "GEO_MAP" || widget.id === "GEO_MAP_0" ? "/api/widgetdata/comparedgeo"
    : widget.id?.startsWith("RELATED_QUERIES") ? "/api/widgetdata/relatedsearches"
    : widget.id?.startsWith("RELATED_TOPICS") ? "/api/widgetdata/relatedsearches"
    : null;
  if (!path) return null;
  const res = await trendsGetJson(path, params);
  return { widgetId: widget.id, path, ...res };
}

export async function getInterestOverTime(q: TrendsQuery) {
  const ex = await explore(q);
  const widget = ex.widgets.find((w) => w.id === "TIMESERIES");
  if (!widget) return { ...ex, timeline: null, error: "TIMESERIES widget not found" };
  const data = await fetchWidget(widget, ex.hl, ex.tz);
  return { ...ex, timeline: data?.data ?? null, widget, raw: data };
}

export async function getRelatedQueries(q: TrendsQuery) {
  const ex = await explore(q);
  const widgets = ex.widgets.filter((w) => (w.id || "").startsWith("RELATED_QUERIES"));
  const results = [];
  for (const widget of widgets) {
    try { results.push(await fetchWidget(widget, ex.hl, ex.tz)); }
    catch (e) { results.push({ widgetId: widget.id, error: e instanceof Error ? e.message : String(e) }); }
  }
  return { ...ex, related: results };
}

export async function getInterestByRegion(q: TrendsQuery & { resolution?: "COUNTRY"|"REGION"|"CITY"|"DMA" }) {
  const ex = await explore(q);
  let widget = ex.widgets.find((w) => w.id === "GEO_MAP" || w.id === "GEO_MAP_0");
  if (widget && q.resolution && widget.request) {
    widget = { ...widget, request: { ...widget.request, resolution: q.resolution } };
  }
  if (!widget) return { ...ex, regions: null, error: "GEO_MAP widget not found" };
  const data = await fetchWidget(widget, ex.hl, ex.tz);
  return { ...ex, regions: data?.data ?? null, widget, raw: data };
}

export async function getAutocomplete(keyword: string, hl?: string) {
  const k = String(keyword || "").trim();
  if (!k) throw new Error("keyword is required");
  const res = await trendsGetJson(`/api/autocomplete/${encodeURIComponent(k)}`, { hl: resolveHl(hl) });
  return res;
}

export async function getDailyTrends(opts: { geo?: string; hl?: string; tz?: number|string; ed?: string; ns?: number|string } = {}) {
  const geo = normalizeGeo(opts.geo) || "US";
  const hl = resolveHl(opts.hl);
  const tz = resolveTz(opts.tz);
  const ed = opts.ed || new Date().toISOString().slice(0,10).replace(/-/g, "");
  const res = await trendsGetJson("/api/dailytrends", { hl, tz, ed, geo, ns: opts.ns ?? 15 });
  return res;
}

export async function getRealtimeTrends(opts: { geo?: string; hl?: string; tz?: number|string; cat?: string; fi?: string; fs?: string; ri?: string; rs?: string; sort?: number|string } = {}) {
  const geo = normalizeGeo(opts.geo) || "US";
  const hl = resolveHl(opts.hl);
  const tz = resolveTz(opts.tz);
  const res = await trendsGetJson("/api/realtimetrends", { hl, tz, cat: opts.cat ?? "all", fi: opts.fi ?? "0", fs: opts.fs ?? "0", geo, ri: opts.ri ?? "300", rs: opts.rs ?? "20", sort: opts.sort ?? "0" });
  return res;
}

export async function getCategories(hl?: string) {
  return trendsGetJson("/api/explore/pickers/category", { hl: resolveHl(hl) });
}

export async function getGeos(hl?: string) {
  return trendsGetJson("/api/explore/pickers/geo", { hl: resolveHl(hl) });
}

export function getEndpointCatalog() {
  return GOOGLE_TRENDS_ENDPOINTS;
}

export function serializeUpstreamError(err: unknown) {
  if (err instanceof GoogleTrendsUpstreamError) {
    return { ok: false, error: err.message, status: err.status, upstreamBody: err.body };
  }
  return { ok: false, error: err instanceof Error ? err.message : String(err), status: 500 };
}
