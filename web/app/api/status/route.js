// GET /api/status -> { ok, checks, contracts, at }; 503 when any check fails (for uptime monitors).
import { json } from "../../../lib/chain";
import { status } from "../../../lib/status";

export const dynamic = "force-dynamic";
export async function GET() {
  const s = await status();
  return json(s, s.ok ? 200 : 503);
}
