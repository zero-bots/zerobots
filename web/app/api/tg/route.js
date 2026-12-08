// Telegram webhook for the ZeroBots bot. Off (404) until TELEGRAM_BOT_TOKEN is set in Vercel. The webhook secret is derived
// from the token, so the token is the only setting. GET /api/tg?setup=1 registers this URL with Telegram (safe to repeat).
import { createHash } from "node:crypto";
import { handle } from "../../../lib/tgbot";

const TOKEN = () => process.env.TELEGRAM_BOT_TOKEN || "";
const secret = () => createHash("sha256").update("zerobots-tg:" + TOKEN()).digest("hex").slice(0, 48);
const api = (method, body) => fetch(`https://api.telegram.org/bot${TOKEN()}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({ ok: false }));

export async function GET(req) {
  if (!TOKEN()) return new Response("bot off", { status: 404 });
  if (new URL(req.url).searchParams.get("setup") !== "1") return Response.json({ ok: true });
  const url = new URL("/api/tg", req.url).href.replace(/^http:/, "https:");
  const r = await api("setWebhook", { url, secret_token: secret(), allowed_updates: ["message"], drop_pending_updates: true });
  // Menu button opens the app as a Mini App; command list for the "/" menu.
  const app = new URL("/app", req.url).href.replace(/^http:/, "https:");
  const menu = await api("setChatMenuButton", { menu_button: { type: "web_app", text: "Open app", web_app: { url: app } } });
  const cmds = await api("setMyCommands", { commands: [["howto", "First steps"], ["remind", "Today's check-in"], ["tip", "Tip of the day"], ["app", "Open the app"], ["faq", "Common questions"], ["help", "What I can do"]].map(([command, description]) => ({ command, description })) });
  return Response.json({ ok: !!r.ok, description: r.description || null, menu: !!menu.ok, commands: !!cmds.ok });
}

export async function POST(req) {
  if (!TOKEN()) return new Response("bot off", { status: 404 });
  if (req.headers.get("x-telegram-bot-api-secret-token") !== secret()) return new Response("forbidden", { status: 403 });
  const update = await req.json().catch(() => ({}));
  const isRestricted = async (chat_id, user_id) => (await api("getChatMember", { chat_id, user_id })).result?.status === "restricted";
  for (const [method, body] of await handle(update, { me: process.env.TELEGRAM_BOT_USERNAME || "zero_bots_bot", isRestricted })) await api(method, body);
  return Response.json({ ok: true }); // always 200 so Telegram does not retry
}
