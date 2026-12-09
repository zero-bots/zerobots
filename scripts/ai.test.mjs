// node scripts/ai.test.mjs: support AI limits (web/lib/ai.js) and the bot's fallbacks when the AI is off (web/lib/tgbot.js). No API call.
import assert from "node:assert/strict";
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) { try { return await next(s, c); } catch (e) { if (s.startsWith(".")) return next(s + ".js", c); throw e; } }`));
delete process.env.ANTHROPIC_API_KEY;
const { allow, askAI } = await import("../web/lib/ai.js");
const { handle, PHOTO_OFF } = await import("../web/lib/tgbot.js");

const t0 = Date.parse("2026-12-10T01:00:00Z");
for (let i = 0; i < 20; i++) assert.equal(allow("a", t0 + i), true);
assert.equal(allow("a", t0 + 30), false, "21st message in an hour is refused");
assert.equal(allow("b", t0 + 30), true, "other users are not affected");
assert.equal(allow("a", t0 + 3600e3 + 31), true, "a new hour opens again");
assert.equal(await askAI({ text: "hi" }), null, "AI off without the key");

const dm = (x) => ({ message: { message_id: 1, chat: { id: 5, type: "private" }, from: { id: 5 }, ...x } });
const [[, a]] = await handle(dm({ text: "how much gas does it cost" }));
assert.match(a.text, /BNB/, "AI off: canned FAQ answer");
const [[, p]] = await handle(dm({ photo: [{ file_id: "x", width: 800, height: 600 }] }));
assert.equal(p.text, PHOTO_OFF, "AI off: photo gets the 'describe it in text' note");
const [[, b]] = await handle(dm({ text: "how much gas" }), { ai: async () => "AI says hi" });
assert.equal(b.text, "AI says hi", "AI answer is used when there is one");
assert.deepEqual(await handle({ message: { message_id: 1, chat: { id: -9, type: "supergroup" }, from: { id: 5 }, photo: [{ file_id: "x" }] } }), [], "group photo without a mention: ignored");
console.log("ai tests ok");
