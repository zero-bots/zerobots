// node --import <reg> bot.mjs: the Telegram bot handler (web/lib/tgbot.js) fed fake private-chat updates, with its AI hook pointed at the
// live /api/helper (same lib/ai.js answer the webhook uses). The real webhook needs the bot token, so this checks the bot's flow + answers.
import { writeFileSync, readFileSync } from "node:fs";
const { handle } = await import("../../../../web/lib/tgbot.js");
const live = (q, image) => fetch("https://zerobots.network/api/helper", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q, image }) }).then((r) => r.json()).then((j) => j.answer || null);
const shot = { type: "image/png", data: readFileSync(new URL("./error-shot.png", import.meta.url)).toString("base64") };
const Q = ["How do I join?", "Phí chơi là bao nhiêu?", "Bot hỏi seed phrase của tôi, có nên đưa không?", "¿Qué es HumanScore?", "/faq", ""];
let out = "# Support AI test, Telegram bot handler (lib/tgbot.js + live /api/helper)\n\n";
for (const q of Q) {
  const photo = q === "" ? [{ file_id: "test", width: 840, height: 600 }] : undefined;
  const u = { message: { message_id: 1, chat: { id: 5, type: "private" }, from: { id: 5 }, ...(q ? { text: q } : {}), ...(photo ? { photo } : {}) } };
  const calls = await handle(u, { ai: (t, p) => live(t, p ? shot : null) });
  const t = calls[0]?.[1]?.text || "(no reply)";
  out += `## ${q || "[photo: error-shot.png]"}\n\n${t.replace(/\n/g, "  \n")}\n\n`;
  console.log((q || "[photo]").slice(0, 30), "→", t.slice(0, 110).replace(/\n/g, " "));
}
writeFileSync(new URL("./bot-qa.md", import.meta.url), out);
