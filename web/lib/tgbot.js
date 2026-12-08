// Telegram bot logic (pure: takes an update, returns the Bot API calls to make). The route in app/api/tg sends them.
// Group: delete join/leave notices; new members are restricted for 24 h (no previews, media or stickers), and while a member is
// still restricted any message with a link is deleted. Chat: /start, /help, /remind and free answers from the Helper FAQ (no paid AI).
import { FAQ, match } from "./helper.js";

const SITE = "https://zerobots.network";
const DAY = 86400;
export const LINK = (m) => (m.entities || m.caption_entities || []).some((e) => e.type === "url" || e.type === "text_link") || /\bhttps?:\/\/|t\.me\//i.test(m.text || m.caption || "");
const HELP = `I'm ZeroBots AI. Quests only real Binance Agent ID holders can finish.\n\n• Play: ${SITE}/app\n• Ask me a problem in plain words (for example: "not enough gas")\n• /remind for today's check-in steps\n\nI never ask for keys or seed phrases.`;
const REMIND = `Daily check-in (gas only, under $0.01):\n1. Open ${SITE}/app\n2. Tap "Copy for Binance AI Pro" and paste it into Binance AI Pro\n3. Check the preview, then reply yes\n\nCheck-in resets at 00:00 UTC (07:00 Vietnam).`;
const answer = (text) => {
  const hits = match(text);
  if (!hits.length) return `I don't have an answer for that yet. Try ${SITE}/app (Help button), or ask the team here.`;
  const f = hits[0];
  return `${f.q}\n\n${f.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}${f.links.length ? `\n\n${f.links.map(([u, l]) => `${l}: ${u.startsWith("/") ? SITE + u : u}`).join("\n")}` : ""}`;
};

// isRestricted(chatId, userId) -> Promise<boolean>, only called for group messages that contain a link
export async function handle(update, { me = "zero_bots_bot", now = Math.floor(Date.now() / 1000), isRestricted = async () => false } = {}) {
  const m = update.message;
  if (!m) return [];
  const chat = m.chat.id, group = m.chat.type === "group" || m.chat.type === "supergroup", calls = [];
  if (group && (m.new_chat_members || m.left_chat_member)) {
    calls.push(["deleteMessage", { chat_id: chat, message_id: m.message_id }]);
    for (const u of m.new_chat_members || []) if (!u.is_bot) calls.push(["restrictChatMember", { chat_id: chat, user_id: u.id, until_date: now + DAY, use_independent_chat_permissions: true,
      permissions: { can_send_messages: true, can_send_photos: false, can_send_videos: false, can_send_documents: false, can_send_audios: false, can_send_voice_notes: false, can_send_video_notes: false, can_send_polls: false, can_send_other_messages: false, can_add_web_page_previews: false } }]);
    return calls;
  }
  const text = (m.text || "").trim();
  if (group && m.from && LINK(m) && (await isRestricted(chat, m.from.id))) return [["deleteMessage", { chat_id: chat, message_id: m.message_id }]];
  const cmd = text.match(/^\/(\w+)(@\w+)?/);
  if (cmd && cmd[2] && cmd[2].slice(1).toLowerCase() !== me.toLowerCase()) return [];
  const reply = (t) => [["sendMessage", { chat_id: chat, text: t, reply_to_message_id: m.message_id, link_preview_options: { is_disabled: true } }]];
  if (cmd) return ["start", "help"].includes(cmd[1]) ? reply(HELP) : cmd[1] === "remind" ? reply(REMIND) : cmd[1] === "faq" ? reply(FAQ.map((f) => `• ${f.q}`).join("\n")) : [];
  if (!text) return [];
  if (!group || text.toLowerCase().includes(`@${me.toLowerCase()}`) || m.reply_to_message?.from?.username?.toLowerCase() === me.toLowerCase()) return reply(answer(text.replace(new RegExp(`@${me}`, "ig"), "")));
  return [];
}
