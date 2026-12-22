// GET /api/partner-step?slug=showofhands&from=0x… -> the exact ecosystem quest call (lib/partnerSteps) + the message for Binance AI Pro
import { partnerStep } from "../../../lib/partnerSteps";
import { partnerMessage } from "../../../lib/hub";
import { json } from "../../../lib/chain";
import { PARTNERS } from "../../../lib/partners";
import { isEnded } from "../../../lib/campaignEnd";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const q = new URL(req.url).searchParams, slug = q.get("slug") || "", from = q.get("from") || "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(from)) return json({ error: "from must be a wallet address" }, 400);
  const p = PARTNERS.find((x) => x.slug === slug);
  if (p?.quest != null && isEnded(p.quest)) return json({ slug, error: "This campaign has ended." }, 409);
  try {
    const st = await partnerStep(slug, from);
    if (st.error) return json(st, 409);
    return json({ ...st, message: partnerMessage(st, from) });
  } catch (e) { return json({ slug, error: "Could not read the ecosystem contract on BNB Chain. Try again." }, 502); }
}
