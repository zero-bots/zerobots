// Telegram webhook for the ZeroBots bot. Off (404) until TELEGRAM_BOT_TOKEN is set in Vercel. The webhook secret is derived
// from the token, so the token is the only setting. GET /api/tg?setup=1 registers this URL with Telegram (safe to repeat)
// and sets the menu button, commands, description and short description. The token is never returned.
import { createHash } from "node:crypto";
import { handle, COMMANDS, DESCRIPTION, SHORT } from "../../../lib/tgbot";
import { readStart, okToken, IN_GROUP } from "../../../lib/tgcheck";
import { client, ADDR, registryAbi } from "../../../lib/chain";
import { parseMeta } from "../../../lib/campaign";
import { TG_GROUP } from "../../../lib/socials";

const TOKEN = () => process.env.TELEGRAM_BOT_TOKEN || "";
const secret = () => createHash("sha256").update("zerobots-tg:" + TOKEN()).digest("hex").slice(0, 48);
const api = (method, body) => fetch(`https://api.telegram.org/bot${TOKEN()}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({ ok: false }));

export async function GET(req) {
  if (!TOKEN()) return new Response("bot off", { status: 404 });
  if (new URL(req.url).searchParams.get("setup") !== "1") return Response.json({ ok: true });
  const url = new URL("/api/tg", req.url).href.replace(/^http:/, "https:");
  const r = await api("setWebhook", { url, secret_token: secret(), allowed_updates: ["message"], drop_pending_updates: true });
  // Menu button opens the app as a Mini App; command list for the "/" menu; BotFather texts.
  const app = new URL("/app", req.url).href.replace(/^http:/, "https:");
  const [menu, cmds, desc, short, info, me] = await Promise.all([
    api("setChatMenuButton", { menu_button: { type: "web_app", text: "Open app", web_app: { url: app } } }),
    api("setMyCommands", { commands: COMMANDS.map(([command, description]) => ({ command, description })) }),
    api("setMyDescription", { description: DESCRIPTION }),
    api("setMyShortDescription", { short_description: SHORT }),
    api("getWebhookInfo", {}),
    api("getMe", {}),
  ]);
  return Response.json({ ok: !!r.ok, description: r.description || null, menu: !!menu.ok, commands: !!cmds.ok, about: !!desc.ok && !!short.ok,
    webhook: info.result?.url === url, pending: info.result?.pending_update_count ?? null, lastError: info.result?.last_error_message || null, bot: me.result?.username || null });
}

export async function POST(req) {
  if (!TOKEN()) return new Response("bot off", { status: 404 });
  if (req.headers.get("x-telegram-bot-api-secret-token") !== secret()) return new Response("forbidden", { status: 403 });
  const update = await req.json().catch(() => ({}));
  const site = new URL(req.url).origin.replace(/^http:/, "https:");
  const get = (p) => fetch(site + p).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const isRestricted = async (chat_id, user_id) => (await api("getChatMember", { chat_id, user_id })).result?.status === "restricted";
  const human = (a) => get(`/api/human/${a}`); // public read, never returns an Agent ID name without the owner token
  const quests = async () => (await get("/api/quests"))?.quests || null;
  // "Join Telegram" social task: is this Telegram user in the campaign's public group? Answers with a signed link back to /c/[id].
  const tgJoin = async (code, uid) => {
    const s = readStart(code);
    if (!s || !uid) return { text: "This check link is not valid. Open the campaign page and tap Check again." };
    const c = await client.readContract({ address: ADDR.registry, abi: registryAbi, functionName: "getCampaign", args: [BigInt(s.cid)] }).catch(() => null);
    const g = (parseMeta(c?.metadataURI || "").bonus || []).map((b) => b?.kind === "tg" && TG_GROUP.exec(b.url || "")?.[1]).find(Boolean);
    if (!g) return { text: "This campaign has no Telegram group to check." };
    const page = `${site}/c/${s.cid}`, again = `https://t.me/${process.env.TELEGRAM_BOT_USERNAME || "zero_bots_bot"}?start=${code}`;
    const r = await api("getChatMember", { chat_id: `@${g}`, user_id: uid });
    if (!r.ok) return { text: `I can't check @${g} yet: the project must add @${process.env.TELEGRAM_BOT_USERNAME || "zero_bots_bot"} to the group as an admin. Ask them, then tap Check again.`, rows: [[{ text: "↩️ Back to the campaign", url: page }]] };
    const st = r.result?.status, inside = IN_GROUP.includes(st) || (st === "restricted" && r.result?.is_member);
    if (!inside) return { text: `❌ You're not in @${g} yet.\nJoin the group, then tap Check again.`, rows: [[{ text: `Join @${g}`, url: `https://t.me/${g}` }], [{ text: "🔁 Check again", url: again }]] };
    return { text: `✅ You're in @${g}. Tap below to mark the task on the campaign page.\n(Bonus task: 0 points, not on-chain.)`, rows: [[{ text: "✅ Back to the campaign", url: `${page}?tg=${okToken(s.cid, s.wallet)}` }]] };
  };
  for (const [method, body] of await handle(update, { me: process.env.TELEGRAM_BOT_USERNAME || "zero_bots_bot", isRestricted, human, quests, tgJoin })) await api(method, body);
  return Response.json({ ok: true }); // always 200 so Telegram does not retry
}
