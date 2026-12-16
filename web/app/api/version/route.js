// GET /api/version -> { build } of the deploy serving this request. An installed app that stayed open across a release
// compares it with its own build and reloads when the user comes back to it (otherwise iOS keeps showing the old screens).
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ build: process.env.BUILD_AT || null }, { headers: { "cache-control": "no-store" } });
}
