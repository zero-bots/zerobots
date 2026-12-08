// GET /api/ops?tick=1[&run=<GitHub Actions run id>]: called by GitHub Actions (new campaign issue, site check every 3 h).
// Posts new request cards, closes approved requests that are on-chain now, daily stats once a day, and an alert for a failed
// site check. Safe to call by anyone: every step is idempotent and only reads public data (see lib/ops.js tick()).
import { json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";
import { tick } from "../../../lib/ops";
import { judgeStats } from "../../../lib/judgeStats";

export const dynamic = "force-dynamic";
const api = (method, body) => fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({ ok: false }));

export async function GET(req) {
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.ZB_GITHUB_TOKEN) return json({ ok: false, reason: "ops off: TELEGRAM_BOT_TOKEN or ZB_GITHUB_TOKEN not set" });
  if (limited(req, "ops", 6)) return json({ error: "too many requests, wait a minute" }, 429);
  const q = new URL(req.url).searchParams;
  if (q.get("tick") !== "1") return json({ ok: true });
  try { return json(await tick(api, { run: q.get("run") }, judgeStats)); } catch (e) { return json({ ok: false, reason: String(e?.message || e).slice(0, 200) }, 500); }
}
