// POST /api/helper {q, lang?, image?: {type, data(base64)}} -> {answer} from the support AI (lib/ai.js).
// 501 while ANTHROPIC_API_KEY is not set, 429 when limited: the page then keeps its free quick fixes. Images are never stored.
import { json } from "../../../lib/chain";
import { askAI, aiOn, allow } from "../../../lib/ai";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
export async function POST(req) {
  if (!aiOn()) return json({ error: "AI helper is off" }, 501);
  const b = await req.json().catch(() => ({}));
  const q = typeof b.q === "string" ? b.q.slice(0, 1500) : "";
  let image = null;
  if (b.image) {
    if (!TYPES.includes(b.image.type) || typeof b.image.data !== "string" || b.image.data.length > 4_000_000) return json({ error: "Use a JPG, PNG or WebP screenshot under 5 MB" }, 400);
    image = { type: b.image.type, data: b.image.data };
  }
  const who = "web:" + ((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "?");
  if (!q.trim() && !image) return json({ error: "empty" }, 400);
  if (!allow(who)) return json({ error: "Too many messages, try again in a few minutes" }, 429);
  const answer = await askAI({ text: q, image, who: null, lang: typeof b.lang === "string" ? b.lang.slice(0, 5) : "" });
  return answer ? json({ answer }) : json({ error: "busy" }, 503);
}
