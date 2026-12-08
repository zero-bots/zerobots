/** @type {import('next').NextConfig} */
const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
];
export default {
  poweredByHeader: false,
  env: { BUILD_AT: new Date().toISOString() }, // "Last deploy" on /status
  outputFileTracingIncludes: { "/api/card": ["./lib/fonts/**"], "/github-preview": ["./lib/fonts/**"] }, // fonts are read at request time
  async headers() {
    const cors = { key: "access-control-allow-origin", value: "*" };
    return [
      { source: "/:path*", headers: security },
      { source: "/:file(skill.md|llms.txt)", headers: [cors, { key: "content-type", value: "text/plain; charset=utf-8" }] },
      { source: "/:file(agent.json|openapi.json|contracts.json|daily-hub.json|embed.js)", headers: [cors] },
      { source: "/.well-known/:file*", headers: [cors] },
      { source: "/sw.js", headers: [{ key: "cache-control", value: "no-cache" }, { key: "content-type", value: "application/javascript; charset=utf-8" }] },
    ];
  },
};
