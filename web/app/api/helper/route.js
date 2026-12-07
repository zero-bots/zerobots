// POST /api/helper -> AI answers for the ZeroBots Helper. Off (501) until HELPER_AI_KEY is set on the server; the free
// helper in the page (components/Helper.js) works without it. No paid API is called from here today.
import { json } from "../../../lib/chain";

export async function POST() {
  if (!process.env.HELPER_AI_KEY) return json({ error: "AI helper is not switched on. Use the quick fixes or ask in Telegram: https://t.me/zerobots_chat" }, 501);
  return json({ error: "not implemented yet" }, 501);
}
