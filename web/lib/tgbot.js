// Telegram bot logic (pure: takes an update, returns the Bot API calls to make). The route in app/api/tg sends them.
// Group: delete join/leave notices; new members are restricted for 24 h (no previews, media or stickers), and while a member is
// still restricted any message with a link is deleted. Chat: /start /join /app /pass /score /quests /checkin /links /safety /help
// (+ /howto /remind /tip /faq; /id answers in groups and chats) and free answers from the Helper FAQ (no paid AI). Only real on-chain data, never an Agent ID name.
import { FAQ, match } from "./helper.js";

const SITE = "https://zerobots.network";
const DAY = 86400;
export const LINK = (m) => (m.entities || m.caption_entities || []).some((e) => e.type === "url" || e.type === "text_link") || /\bhttps?:\/\/|t\.me\//i.test(m.text || m.caption || "");
const SAFE = "🔒 We never DM first and never ask for your seed phrase.";

// Texts for BotFather fields, set by GET /api/tg?setup=1.
export const DESCRIPTION = `🤖 ZeroBots: on-chain quests on BNB Chain where only Agent ID holders count. One Agent ID = one player.

This bot helps you:
• Join in 3 steps
• Check any wallet's Human Pass and HumanScore
• Find live quests
• Verify Telegram tasks in project campaigns

Tap START 👇
${SAFE}`;
export const SHORT = "Anti-bot quests on BNB Chain. One Agent ID = one player. zerobots.network · News: @zerobots_news";
export const COMMANDS = [["start", "Start here"], ["join", "How to join in 3 steps"], ["app", "Open ZeroBots"], ["pass", "Check a Human Pass: /pass 0x…"],
  ["score", "HumanScore of a wallet: /score 0x…"], ["quests", "Live quests"], ["checkin", "How to do today's check-in"], ["links", "Official links"],
  ["safety", "Stay safe from scams"], ["help", "All commands"]];

const START = `👋 Welcome, human!

ZeroBots = on-chain quests on BNB Chain where only Agent ID holders count. One Agent ID = one player. Zero bots.

🎫 Free Human Pass (soulbound, gas only)
✅ Daily on-chain check-in + streaks
🏅 Quests, badges and HumanScore

New here? Tap /join
Check a wallet: /pass 0x… or /score 0x…
🤖 I'm ZeroBots AI: ask me anything about ZeroBots, in any language, or send a screenshot of an error.

${SAFE}`;
const JOIN = `How to join (about 2 minutes) 👇

You need an Agent ID in your Binance Agentic Wallet.

1. Open zerobots.network/app → tap Mint
2. Tap "Copy for my AI"
3. Paste into Binance AI Pro (Developer Mode on) → check the preview → approve

Done! Come back every day to check in the same way.
No Agent ID yet? Binance App → Wallet → Agent ID.`;
const CHECKIN = `✅ Daily check-in (1 tap, gas only)

1. Open zerobots.network/app → Check in
2. Tap "Copy for my AI"
3. Paste into Binance AI Pro → approve

One check-in per day (UTC). Don't break your streak 🔥`;
const LINKS = `🔗 Official ZeroBots links
🌐 zerobots.network
𝕏 x.com/zero_bots
📢 t.me/zerobots_news
💬 t.me/zerobots_chat
💻 github.com/zero-bots/zerobots
📜 Contracts: zerobots.network/contracts

Anything else is not us.`;
const SAFETY = `🔒 Stay safe

ZeroBots will NEVER:
❌ DM you first
❌ ask for your seed phrase or private key
❌ ask you to approve unlimited tokens
❌ ask for a "verification" payment

Always check the preview in Binance AI Pro before you approve.
Only official site: zerobots.network`;
const HELP = `🤖 ZeroBots bot commands

/join  How to join in 3 steps
/app  Open ZeroBots
/pass 0x…  Check a Human Pass
/score 0x…  HumanScore of a wallet
/quests  Live quests
/checkin  Today's check-in
/links  Official links
/safety  Stay safe

⚠️ Points and badges are not tokens and have no cash value.`;
export const TIPS = [
  "Check in every day: a 7-day streak lifts your HumanScore.",
  "Always read the preview in Binance AI Pro: value 0, approvals none, To = a ZeroBots contract.",
  "Your Human Pass is soulbound: it cannot be sold or moved, so nobody can buy your place.",
  "Lost your streak? Your longest streak still counts on your card.",
  `Not sure an address is ZeroBots? Check ${SITE}/contracts before you sign.`,
  "Points and badges have no cash value. Anyone who sells them is a scammer.",
  `Projects can run their own bot-free quest: ${SITE}/create`,
];
export const tipOf = (now) => TIPS[Math.floor(now / DAY) % TIPS.length];
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const ADDR_HELP = (c) => `Send a wallet address like this:\n/${c} 0x7C31435E13391D793452a5F2ddeaFCf01aE885b6`;
export const PHOTO_OFF = "Screenshots work once the AI helper is on. For now, describe the error in text (or type /faq).\nNever send a screenshot that shows a seed phrase or private key.";
const answer = (text) => {
  const hits = match(text);
  if (!hits.length) return HELP; // private chat fallback
  const f = hits[0];
  return `${f.q}\n\n${f.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}${f.links.length ? `\n\n${f.links.map(([u, l]) => `${l}: ${u.startsWith("/") ? SITE + u : u}`).join("\n")}` : ""}`;
};

export function passText(a, h) {
  return h?.hasPass ? `✅ ${short(a)} is a verified human\n🎫 Human Pass #${h.passId}` : `❌ ${short(a)} has no Human Pass yet.\nMint one for free: /join`;
}
export function scoreText(a, h) {
  const b = h.breakdown;
  return `🧮 HumanScore of ${short(a)}: ${h.score}/100\n\nAgent ID + Human Pass: ${b.agentIdAndPass}\nCheck-in streak: ${b.streak}\nBadges: ${b.badges}\nPartner apps: ${b.dapps}\nActive days: ${b.days}\n\nFull card: zerobots.network/u/${a}`;
}
export function questsText(qs) {
  const open = (qs || []).filter((q) => q.active && !q.unlisted).slice(0, 5);
  if (!open.length) return "🏅 Live quests\n\nNo quest is open right now. Check back soon: zerobots.network/app";
  return `🏅 Live quests\n\n${open.map((q) => `• ${q.name}\n  zerobots.network/app?quest=${q.id}`).join("\n")}\n\nOpen one: zerobots.network/app`;
}

// isRestricted(chatId, userId) -> Promise<boolean>, only called for group messages that contain a link.
// human(address) -> /api/human JSON (no name) or null; quests() -> /api/quests list or null.
export async function handle(update, { me = "zero_bots_bot", now = Math.floor(Date.now() / 1000), isRestricted = async () => false, human = async () => null, quests = async () => null, tgJoin = async () => null, ai = async () => null } = {}) {
  const m = update.message;
  if (!m) return [];
  const chat = m.chat.id, group = m.chat.type === "group" || m.chat.type === "supergroup", calls = [];
  if (group && (m.new_chat_members || m.left_chat_member)) {
    calls.push(["deleteMessage", { chat_id: chat, message_id: m.message_id }]);
    for (const u of m.new_chat_members || []) if (!u.is_bot) calls.push(["restrictChatMember", { chat_id: chat, user_id: u.id, until_date: now + DAY, use_independent_chat_permissions: true,
      permissions: { can_send_messages: true, can_send_photos: false, can_send_videos: false, can_send_documents: false, can_send_audios: false, can_send_voice_notes: false, can_send_video_notes: false, can_send_polls: false, can_send_other_messages: false, can_add_web_page_previews: false } }]);
    return calls;
  }
  const text = (m.text || m.caption || "").trim();
  if (group && m.from && LINK(m) && (await isRestricted(chat, m.from.id))) return [["deleteMessage", { chat_id: chat, message_id: m.message_id }]];
  const cmd = text.match(/^\/(\w+)(@\w+)?(?:\s+(\S+))?/);
  if (cmd && cmd[2] && cmd[2].slice(1).toLowerCase() !== me.toLowerCase()) return [];
  const btn = (t, u) => ({ text: t, url: u });
  const topic = m.is_topic_message ? m.message_thread_id : undefined; // replies stay in the forum topic they came from
  const send = (t, rows) => [["sendMessage", { chat_id: chat, ...(topic ? { message_thread_id: topic } : {}), text: t, reply_to_message_id: m.message_id, link_preview_options: { is_disabled: true }, ...(rows ? { reply_markup: { inline_keyboard: rows } } : {}) }]];
  // The app opens as a Telegram Mini App in private chats (web_app button); groups only allow a normal link button.
  const openBtn = group ? btn("🚀 Open ZeroBots", `${SITE}/app`) : { text: "🚀 Open ZeroBots", web_app: { url: `${SITE}/app` } };
  if (cmd) {
    const c = cmd[1].toLowerCase(), arg = cmd[3] || "";
    if (c === "start" && arg && !group) { const r = await tgJoin(arg, m.from?.id); if (r) return send(r.text, r.rows); }
    if (c === "start") return send(START, [[openBtn], [btn("📢 News", "https://t.me/zerobots_news"), btn("💬 Chat", "https://t.me/zerobots_chat")]]);
    if (c === "join" || c === "howto") return send(JOIN, [[openBtn]]);
    if (c === "app") return send("Open ZeroBots 👇\nzerobots.network/app", [[openBtn]]);
    if (c === "checkin" || c === "remind") return send(CHECKIN, [[openBtn]]);
    if (c === "links") return send(LINKS);
    if (c === "safety") return send(SAFETY);
    if (c === "help") return send(HELP);
    if (c === "tip") return send(`Tip of the day: ${tipOf(now)}`);
    if (c === "faq") return send(FAQ.map((f) => `• ${f.q}`).join("\n"));
    if (c === "id") return send(group ? `Chat id: ${chat}${topic ? `\nTopic id: ${topic}` : ""}\nYour user id: ${m.from?.id ?? "?"}` : `Your Telegram user id: ${chat}\n(This chat's id is the same number.)`);
    if (c === "quests") { const q = await quests(); return send(q ? questsText(q) : "Quests are not answering right now. Try again in a minute."); }
    if (c === "pass" || c === "score") {
      if (!/^0x[0-9a-fA-F]{40}$/.test(arg)) return send(ADDR_HELP(c));
      const h = await human(arg);
      if (!h) return send("The chain is not answering right now. Try again in a minute.");
      return send(c === "pass" ? passText(arg, h) : scoreText(arg, h));
    }
    return group ? [] : send(HELP);
  }
  if (!text && !m.photo) return [];
  // Questions (and error screenshots) go to the support AI when it is on (lib/ai.js), else to the free FAQ answers.
  if (!group || text.toLowerCase().includes(`@${me.toLowerCase()}`) || m.reply_to_message?.from?.username?.toLowerCase() === me.toLowerCase()) {
    const t = text.replace(new RegExp(`@${me}`, "ig"), "").trim();
    const a = await ai(t, m.photo || null, `tg:${m.from?.id ?? chat}`);
    return send(a || (t ? answer(t) : PHOTO_OFF));
  }
  return [];
}
