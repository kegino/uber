const CORS_HEADERS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type,x-uber-key,authorization" };
function json(data: unknown, init?: ResponseInit) {
  const h = new Headers(init?.headers);
  for (const [k,v] of Object.entries(CORS_HEADERS)) h.set(k,v);
  if (!h.has("content-type")) h.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { ...init, headers: h });
}
import { createFileRoute } from "@tanstack/react-router";
import { getDailyTrends, getRealtimeTrends, serializeUpstreamError } from "@/server/features/uber-trends/service";

export const Route = createFileRoute("/api/trends/trending")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      GET: async ({ request }) => {
        try {
          const u = new URL(request.url);
          const mode = (u.searchParams.get("mode") || "daily").toLowerCase();
          if (mode === "realtime") {
            return json({ ok: true, ...(await getRealtimeTrends({ geo: u.searchParams.get("geo") || undefined, hl: u.searchParams.get("hl") || undefined, tz: u.searchParams.get("tz") || undefined, cat: u.searchParams.get("cat") || undefined })) });
          }
          return json({ ok: true, ...(await getDailyTrends({ geo: u.searchParams.get("geo") || undefined, hl: u.searchParams.get("hl") || undefined, tz: u.searchParams.get("tz") || undefined, ed: u.searchParams.get("ed") || undefined, ns: u.searchParams.get("ns") || undefined })) });
        } catch (err) { const e = serializeUpstreamError(err); return json(e, { status: e.status || 500 }); }
      },
    },
  },
});
