// POST /api/draft {name, project, description, website, x, days, level, minScore, reward, tasks:[{type, target, amount, points, label}]}
// -> { previewUrl }: a /create link with the draft filled in. Nothing is created or stored; the creator reviews and sends it.
import { json, SITE } from "../../../lib/chain";
import { cleanDraft, previewLink } from "../../../lib/draft";

export async function POST(req) {
  const d = cleanDraft(await req.json().catch(() => null));
  if (d.error) return json({ error: d.error }, 400);
  return json({ previewUrl: previewLink(SITE, d), draft: d, note: "Open the link, check every field, then send the transactions from the creator wallet. Nothing was created." });
}
export function OPTIONS() {
  return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type" } });
}
