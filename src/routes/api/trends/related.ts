const CORS_HEADERS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type,x-uber-key,authorization" };
function json(data: unknown, init?: ResponseInit) {
  const h = new Headers(init?.headers);
  for (const [k,v] of Object.entries(CORS_HEADERS)) h.set(k,v);
  if (!h.has("content-type")) h.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { ...init, headers: h });
}
import { createFileRoute } from "@tanstack/react-router";
import { getRelatedQueries, serializeUpstreamError } from "@/server/features/uber-trends/service";

export const Route = createFileRoute("/api/trends/related")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      GET: async ({ request }) => {
        try {
          const u = new URL(request.url);
          const keywords = (u.searchParams.get("keywords") || u.searchParams.get("q") || "").split(",").map(s=>s.trim()).filter(Boolean);
          const data = await getRelatedQueries({
            keywords,
            geo: u.searchParams.get("geo") || undefined,
            period: u.searchParams.get("period") || undefined,
            hl: u.searchParams.get("hl") || undefined,
            tz: u.searchParams.get("tz") || undefined,
          });
          return json({ ok: true, ...data });
        } catch (err) { const e = serializeUpstreamError(err); return json(e, { status: e.status || 500 }); }
      },
      POST: async ({ request }) => {
        try {
          const body = await request.json().catch(() => ({}));
          const data = await getRelatedQueries({ keywords: body.keywords ?? body.q ?? [], geo: body.geo, period: body.period, hl: body.hl, tz: body.tz });
          return json({ ok: true, ...data });
        } catch (err) { const e = serializeUpstreamError(err); return json(e, { status: e.status || 500 }); }
      },
    },
  },
});
