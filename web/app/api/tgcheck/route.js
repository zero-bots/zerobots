// GET /api/tgcheck?campaign=N&address=0x..  -> { start }: the bot link that checks this wallet's "Join Telegram" task
// GET /api/tgcheck?campaign=N&tg=<token>    -> { ok, wallet }: is a result link from the bot genuine (see lib/tgcheck.js)
import { isAddress } from "viem";
import { json } from "../../../lib/chain";
import { startCode, readOk } from "../../../lib/tgcheck";

export async function GET(req) {
  const q = new URL(req.url).searchParams, cid = q.get("campaign");
  if (!/^\d{1,6}$/.test(cid || "")) return json({ error: "campaign is required" }, 400);
  if (q.get("tg")) { const w = readOk(Number(cid), q.get("tg")); return json({ ok: !!w, wallet: w || null }); }
  const a = q.get("address");
  if (!a || !isAddress(a)) return json({ error: "address is required" }, 400);
  const code = startCode(Number(cid), a);
  if (!code) return json({ error: "bot check is not set up" }, 503);
  return json({ start: `https://t.me/${process.env.TELEGRAM_BOT_USERNAME || "zero_bots_bot"}?start=${code}` });
}
