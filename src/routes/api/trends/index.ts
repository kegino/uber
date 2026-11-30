const CORS_HEADERS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type,x-uber-key,authorization" };
function json(data: unknown, init?: ResponseInit) {
  const h = new Headers(init?.headers);
  for (const [k,v] of Object.entries(CORS_HEADERS)) h.set(k,v);
  if (!h.has("content-type")) h.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { ...init, headers: h });
}
import { createFileRoute } from "@tanstack/react-router";
import { getEndpointCatalog } from "@/server/features/uber-trends/service";

export const Route = createFileRoute("/api/trends/")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      GET: async () => json({ ok: true, endpoints: getEndpointCatalog(), note: "Uber Trends API - Google Trends endpoints for keyword research" }),
    },
  },
});
