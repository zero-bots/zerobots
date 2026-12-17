// GET /api/status -> { ok, checks, contracts, at }; 503 when any check fails (for uptime monitors).
import { json } from "../../../lib/chain";
import { status } from "../../../lib/status";

export const dynamic = "force-dynamic";
export async function GET() {
  const s = await status();
  const r = json(s, s.ok ? 200 : 503);
  if (s.ok) r.headers.set("cache-control", "public, max-age=0, s-maxage=60"); // monitors and the /status page share one chain read a minute (Vercel CPU)
  return r;
}
