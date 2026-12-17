// The public origin of a request. Behind a reverse proxy (Caddy on the VPS) Next.js sees its own listen address
// (localhost:3000), so absolute links and redirects use the forwarded host instead. Plain hosts (Vercel, local) are unchanged.
export function originOf(req) {
  const u = new URL(req.url), h = req.headers;
  const host = (h.get("x-forwarded-host") || h.get("host") || u.host).split(",")[0].trim();
  const proto = (h.get("x-forwarded-proto") || u.protocol.replace(":", "")).split(",")[0].trim();
  return `${proto === "http" && !/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? "https" : proto}://${host}`;
}
