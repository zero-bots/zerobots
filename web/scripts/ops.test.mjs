import assert from "node:assert/strict";
process.env.ADMIN_USER_ID = "42"; process.env.ZB_GITHUB_TOKEN = "test";
const ops = await import("../lib/ops.js");
const { parseIssue } = await import("../lib/requests.js");

const raw = { number: 4, html_url: "https://github.com/zero-bots/zerobots/issues/4", created_at: "2026-12-08T00:00:00Z", state: "open", title: "Campaign request: Demo",
  labels: [{ name: "campaign" }, { name: "carded" }, { name: "pending" }],
  body: "**Project:** DemoSwap\n**Campaign:** First swap\n**Links:** https://demo.xyz\n**Creator wallet:** 0x7c31435e13391d793452a5f2ddeafcf01ae885b6\n\n**Tasks:**\n1. Swap — CONTRACT_CALL, contract `0xabc`, +20 points" };
const x = parseIssue(raw);
const card = ops.cardText(x, "✅ Approved");
assert.match(card, /DemoSwap · First swap/); assert.match(card, /Wallet: 0x7C31…85b6/); assert.match(card, /1\. Swap — CONTRACT_CALL, contract …/); assert.match(card, /✅ Approved$/);

assert.deepEqual(ops.parseData("a:4"), { act: "a", n: 4, prev: null, at: null });
const u = ops.undoRow(4, "pending", 1000)[0].callback_data;
assert.ok(u.length <= 64, "callback_data max 64 bytes");
assert.deepEqual(ops.parseData(u), { act: "u", n: 4, prev: "pending", at: 1000 });
assert.equal(ops.parseData("x:1"), null); assert.equal(ops.parseData("a:1; drop"), null);
assert.deepEqual(ops.nextLabels(["campaign", "carded", "pending"], "approved"), ["campaign", "carded", "approved"]);
assert.equal(ops.statusOf(["campaign", "approved"]), "approved"); assert.equal(ops.statusOf(["campaign"]), "pending");
assert.match("✏️ Changes for request #12 · card 345\nReply…", ops.ASK_RE);

// Fake GitHub + Telegram: record every call.
const gh = [], tg = [];
globalThis.fetch = async (url, o = {}) => {
  gh.push([o.method || "GET", String(url).replace("https://api.github.com/repos/zero-bots/zerobots", ""), o.body ? JSON.parse(o.body) : null]);
  const path = gh.at(-1)[1];
  const body = path.startsWith("/issues?labels=ops-config") ? [{ number: 9, body: '```json\n{"chat":-100,"topics":{"requests":2,"approved":3,"changes":4,"bugs":5,"stats":6}}\n```' }]
    : path === "/issues/4" ? raw : {};
  return { ok: true, status: 200, json: async () => body };
};
const api = async (method, body) => { tg.push([method, body]); return { ok: true, result: { message_thread_id: 7 } }; };
const cq = (data, from = 42) => ({ id: "q", from: { id: from }, data, message: { message_id: 50, message_thread_id: 2, chat: { id: -100 } } });

await ops.callback(cq("a:4", 7), api);
assert.deepEqual(tg.pop(), ["answerCallbackQuery", { callback_query_id: "q", text: "Admins only", show_alert: true }]);
assert.equal(gh.length, 0, "a stranger's press changes nothing");

await ops.callback(cq("a:4"), api, 5000);
assert.deepEqual(gh.find((c) => c[0] === "PUT")[2], { labels: ["campaign", "carded", "approved"] });
assert.ok(gh.some((c) => c[0] === "POST" && c[1] === "/issues/4/comments"));
assert.deepEqual(tg.map((c) => c[0]), ["deleteMessage", "sendMessage", "answerCallbackQuery"]);
const moved = tg[1][1];
assert.equal(moved.message_thread_id, 3, "card moves to Approved"); assert.match(moved.text, /approve-creator\.js/);
assert.equal(ops.parseData(moved.reply_markup.inline_keyboard[0][0].callback_data).prev, "pending");

tg.length = 0; gh.length = 0;
await ops.callback(cq(ops.undoRow(4, "pending", 1000)[0].callback_data), api, 1000 + 601);
assert.deepEqual(tg.map((c) => c[0]), ["editMessageReplyMarkup", "answerCallbackQuery"]); assert.match(tg[1][1].text, /expired/);
assert.ok(!gh.some((c) => c[0] !== "GET"), "an expired undo writes nothing");

tg.length = 0; gh.length = 0;
const done = await ops.reply({ message_id: 60, chat: { id: -100 }, from: { id: 42 }, text: "Add your X link", reply_to_message: { message_id: 55, text: "✏️ Changes for request #4 · card 50\nReply…" } }, api, 2000);
assert.equal(done, true);
assert.deepEqual(gh.find((c) => c[0] === "PUT")[2], { labels: ["campaign", "carded", "changes-requested"] });
assert.match(gh.find((c) => c[1] === "/issues/4/comments")[2].body, /Add your X link/);
assert.deepEqual(tg.filter((c) => c[0] === "deleteMessage").map((c) => c[1].message_id), [50, 55, 60]);
assert.equal(tg.at(-1)[1].message_thread_id, 4, "posted in Needs changes");
assert.equal(await ops.reply({ message_id: 61, chat: { id: -100 }, from: { id: 7 }, text: "spam", reply_to_message: { message_id: 55, text: "✏️ Changes for request #4 · card 50" } }, api), false);
console.log("ops ok");
