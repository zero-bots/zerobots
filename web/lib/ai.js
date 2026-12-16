// ZeroBots support AI: one short answer about ZeroBots, used by the web Helper (/api/helper) and the Telegram bot (/api/tg).
// Off until ANTHROPIC_API_KEY is set on the server: askAI() then returns null and both keep their free canned answers.
import Anthropic from "@anthropic-ai/sdk";
import { FAQ } from "./helper.js";
import { NAV } from "./nav.js";

const SITE = "https://zerobots.network";
const MODEL = "claude-haiku-5-5";
export const aiOn = () => !!process.env.ANTHROPIC_API_KEY;

// shortcut: counters live in this server instance's memory, so the limits are per instance (a cold start resets them).
// Upgrade to a shared store (KV) if traffic grows. A monthly spend limit in the Anthropic Console is the hard cap.
const PER_HOUR = 30, DAILY = Number(process.env.AI_DAILY_MAX || 1500);
const hits = new Map(), day = { d: "", n: 0 };
export function allow(who, now = Date.now()) {
  const d = new Date(now).toISOString().slice(0, 10);
  if (day.d !== d) { day.d = d; day.n = 0; hits.clear(); }
  if (day.n >= DAILY) return false;
  const h = (hits.get(who) || []).filter((t) => now - t < 3600e3);
  if (h.length >= PER_HOUR) { hits.set(who, h); return false; }
  h.push(now); hits.set(who, h); day.n++;
  return true;
}

const RULES = `You are the ZeroBots support helper on zerobots.network and in the ZeroBots Telegram bot.
Answer questions about ZeroBots, the Binance Agentic Wallet, Binance Agent ID, Binance AI Pro, how to join, costs and safety.
- Always reply in the language of the user's message, whatever language it is. If the message is only a screenshot, reply in the language of the text in the screenshot (or the site language given), else English. Short and on point: under 90 words, at most 5 short lines or numbered steps, plain text only (no **bold**, no # headings, no tables).
- Use only the facts below. If you don't know, say so and point to the Telegram chat https://t.me/zerobots_chat. Never invent addresses, numbers, dates or features.
- When it helps, end with one link to the right page (full URL from the page list).
- Off-topic questions (other projects, coding help, general chat): say in one line that you only help with ZeroBots.
- Never give financial or investment advice and never talk about token prices. Points and badges are not tokens and have no cash value; never promise rewards, airdrops or values.
- Never ask for, and tell users never to share, seed phrases, private keys, passwords or 2FA codes. If a screenshot shows one, tell them to delete it and move funds to a new wallet.
- Every transaction needs the user's own preview and confirmation. Never tell anyone to skip previews or confirmations.
- Never show Agent ID names; wallets are shown as short addresses. ZeroBots is built by one independent builder, not affiliated with Binance; never say "team".
- If the message is an error from Binance AI Pro, explain the likely cause and the fix in steps.`;

const FACTS = `Facts:
- ZeroBots: on-chain quests on BNB Chain (mainnet) where only wallets with a Binance Agent ID count: one Agent ID, one player. Bots without an Agent ID can't play.
- Start: open ${SITE}/app, paste your Binance Agentic Wallet address (or connect Binance Wallet), get the free Human Pass (soulbound), then check in daily and do quests for points and soulbound badges. Each step is a transaction you confirm.
- With AI: open Binance AI Pro (Binance app → AI Pro, linked to the Agentic Wallet; the regular Binance AI chat can't use the wallet), turn on Developer Mode (Agentic Wallet → Settings → Developer Mode), paste the message ZeroBots copies for you, check each preview (value 0 BNB, no token approvals) and confirm. Binance AI Pro shows about 5 confirmation cards per chat, so ZeroBots gives steps in batches of up to 5: start a new chat for each batch. "Insufficient Credits" is Binance's AI quota, not ZeroBots; done steps stay saved on-chain.
- Costs: ZeroBots is free; each step only costs BNB gas (about 0.00002 BNB, so 5 steps ≈ 0.0001 BNB). Keep about 0.001 BNB in the Agentic Wallet. Some ecosystem quests need a small swap or supply in the ecosystem app (for example 0.0005 BNB on PancakeSwap or Venus) plus gas.
- Daily check-in: once per UTC day (new day at 00:00 UTC); streaks count days in a row. HumanScore: one number 0-100 any app can read on-chain.
- Ecosystem quests: do a real action in an ecosystem app (Explorer) from the Agent ID wallet; ZeroBots finds the transaction on BNB Chain, then you claim the points with a separate ZeroBots transaction you confirm.
- Projects can create bot-free campaigns at ${SITE}/create. Contracts are verified on BscScan; official list ${SITE}/contracts. The contracts are not audited.
- Community: Telegram news https://t.me/zerobots_news, chat https://t.me/zerobots_chat, X https://x.com/zero_bots, Discord https://discord.gg/PDwxmY8Bh, YouTube https://www.youtube.com/@zero_bots.`;

const PAGES = "Pages:\n" + NAV.flatMap(([, l]) => l).map(([h, t, d]) => `- ${t}: ${SITE}${h.replace(/^\/#/, "/#")} (${d})`).join("\n");
const FIXES = "Common problems and fixes:\n" + FAQ.map((f) => `- ${f.q}: ${f.steps.join(" ")}`).join("\n");
const SYSTEM = [RULES, FACTS, PAGES, FIXES].join("\n\n");

let client;
// text: the question; image: optional { type: "image/jpeg"|"image/png"|"image/webp", data: base64 } (never stored).
// Returns the answer text, or null when the AI is off, limited or failed (callers fall back to canned answers).
// who: the person's key for the hourly limit; null when the caller already checked allow().
export async function askAI({ text = "", image = null, who = "anon", lang = "" }) {
  if (!aiOn() || (!text.trim() && !image) || (who !== null && !allow(who))) return null;
  client ||= new Anthropic();
  const content = [];
  if (image) content.push({ type: "image", source: { type: "base64", media_type: image.type, data: image.data } });
  // The site language is only a hint for a bare screenshot: a typed question is answered in its own language.
  content.push({ type: "text", text: text.trim() ? text.trim().slice(0, 1500) : `[Only a screenshot was sent. Explain what it shows and how to fix it.${lang ? ` Site language: ${lang}.` : ""}]` });
  try {
    const r = await client.messages.create({
      model: MODEL, max_tokens: 300, thinking: { type: "disabled" }, output_config: { effort: "low" },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
    }, { timeout: 20_000, maxRetries: 1 });
    if (r.stop_reason === "refusal") return null;
    let out = r.content.filter((b) => b.type === "text").map((b) => b.text).join("").replace(/\*\*|__|^#+\s*/gm, "").trim();
    const cut = out.lastIndexOf("\n");
    if (r.stop_reason === "max_tokens" && cut > 0) out = out.slice(0, cut).trim(); // never end mid-sentence
    return out || null;
  } catch (e) {
    console.error("support ai:", e?.status || "", e?.message || e);
    return null;
  }
}
