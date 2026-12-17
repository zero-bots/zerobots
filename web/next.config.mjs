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
  outputFileTracingRoot: import.meta.dirname, // web/ is the app root (the repo root also has a package-lock for the contracts)
  staticPageGenerationTimeout: 180, // build-time chain reads on a slow public RPC must not fail the build
  env: { BUILD_AT: new Date().toISOString() }, // "Last deploy" on /status
  outputFileTracingIncludes: { "/api/card": ["./lib/fonts/**"], "/api/pass/[id]/image": ["./lib/fonts/**"], "/github-preview": ["./lib/fonts/**"], "/brand/login": ["./brand-assets/manifest.json"], "/brand/studio": ["./brand-assets/**"], "/brand/studio/f/[...p]": ["./brand-assets/**"], "/brand/studio/zip/[proj]": ["./brand-assets/**"] }, // fonts are read at request time
  async rewrites() {
    return [{ source: "/agentic", destination: "/agentic/index.html" }, { source: "/agentic/", destination: "/agentic/index.html" }];
  },
  async redirects() {
    // The network's address (other sites' "tools" ref) is not a file; the runtime only fetches /agentic/agent-manifest.json, so people who open it get the network JSON.
    return [{ source: "/agentic/zerobots", destination: "/agentic/zerobots.network.json", permanent: true }];
  },
  async headers() {
    const cors = { key: "access-control-allow-origin", value: "*" };
    return [
      // Other agent sites load /agentic/bridge/ in a hidden frame (open agentic web spec), so it skips the frame-blocking pair.
      { source: "/:path((?!agentic/bridge/).*)", headers: security },
      { source: "/agentic/bridge/:file*", headers: security.filter((h) => h.key !== "X-Frame-Options" && h.key !== "Content-Security-Policy") },
      { source: "/agentic/:file(agent-manifest.json|zerobots.network.json|zerobots.hocon|links.json|agent-mcp.json|zerobots)", headers: [cors] },
      { source: "/agentic/.well-known/:file*", headers: [cors] },
      { source: "/agentic/runtime/sandbox-worker.js", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'" }] },
      { source: "/:file(skill.md|llms.txt)", headers: [cors, { key: "content-type", value: "text/plain; charset=utf-8" }] },
      { source: "/:file(agent.json|openapi.json|contracts.json|daily-hub.json|embed.js)", headers: [cors] },
      { source: "/.well-known/:file*", headers: [cors] },
      { source: "/sw.js", headers: [{ key: "cache-control", value: "no-cache" }, { key: "content-type", value: "application/javascript; charset=utf-8" }] },
    ];
  },
};
