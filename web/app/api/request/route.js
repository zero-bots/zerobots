// POST /api/request {project, name, wallet, links, tasks, social}: pings the ZeroBots team in Telegram (ADMIN_CHAT_ID) that a
// campaign request was opened. The GitHub issue is the record; this stores nothing. Off when the bot token or chat id is not set.
import { json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";
import { opsConfig } from "../../../lib/ops";

export const dynamic = "force-dynamic";
const clean = (s, n) => String(s || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);

export async function POST(req) {
  if (limited(req, "request", 3)) return json({ error: "too many requests, wait a minute" }, 429);
  const token = process.env.TELEGRAM_BOT_TOKEN;
  // after /setup in the Ops group: the Requests topic; before: ADMIN_CHAT_ID
  const cfg = process.env.ZB_GITHUB_TOKEN ? (await opsConfig().catch(() => null))?.cfg : null;
  const chat = cfg?.chat || process.env.ADMIN_CHAT_ID, topic = cfg?.chat ? cfg.topics?.requests : undefined;
  if (!token || !chat) return json({ ok: true, sent: false });
  const b = await req.json().catch(() => ({}));
  const project = clean(b.project, 40);
  if (!project) return json({ error: "project is required" }, 400);
  const wallet = /^0x[0-9a-fA-F]{40}$/.test(b.wallet || "") ? b.wallet : "not connected";
  const text = [`📝 New campaign request: ${project}`, `Campaign: ${clean(b.name, 48)}`, `Wallet: ${wallet}`, `Links: ${clean(b.links, 300) || "none"}`,
    `Tasks: ${Number(b.tasks) || 0} on-chain, ${Number(b.social) || 0} social`, "", "Inbox: https://zerobots.network/admin/requests",
    "Heads-up only: the card with buttons comes when the GitHub issue is opened."].join("\n");
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, ...(topic ? { message_thread_id: topic } : {}), text, link_preview_options: { is_disabled: true } }) }).then((x) => x.json()).catch(() => ({ ok: false }));
  return json({ ok: true, sent: !!r.ok });
}
