// ZeroBots Ops console in the team's Telegram group (forum topics). No database:
// - a request's state = labels on its GitHub issue (pending, approved, changes-requested, rejected, plus carded / onchain-done)
// - the group id and topic ids = JSON in the body of one GitHub issue labelled "ops-config" (written by /setup)
// Env (Vercel): TELEGRAM_BOT_TOKEN, ADMIN_USER_ID (the owner's Telegram user id), ZB_GITHUB_TOKEN (fine-grained, Issues read+write
// on zero-bots/zerobots). Approve never touches a private key: the owner's setCreator runs on the PC (scripts/approve-queue.js).
import { parseIssue, approveCmd, creatorAbi } from "./requests.js";
import { client, ADDR } from "./chain.js";

export const REPO = "zero-bots/zerobots";
export const TOPICS = [["requests", "Requests", 0x6FB9F0], ["approved", "Approved", 0x8EEE98], ["changes", "Needs changes", 0xFFD67E], ["bugs", "Bugs and alerts", 0xFB6F5F], ["stats", "Daily stats", 0xCB86DB]];
export const STATUS = { p: "pending", c: "changes-requested", a: "approved", r: "rejected" };
const CODE = Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [v, k]));
const TOPIC_OF = { pending: "requests", "changes-requested": "changes", approved: "approved", rejected: "requests" };
export const UNDO_SECS = 600;
export const ASK_RE = /^✏️ Changes for request #(\d+) · card (\d+)/;
const ADMIN = () => String(process.env.ADMIN_USER_ID || "").replace(/[^0-9]/g, ""); // tolerant of quotes, spaces, a pasted "id: …"
export const isAdmin = (id) => !!ADMIN() && String(id) === ADMIN();
const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "not given");

// ---- pure parts (scripts/ops.test.mjs) ----
export function cardText(x, note = "") {
  return [`📝 ${x.project}${x.campaign ? ` · ${x.campaign}` : ""}`, `Request #${x.n} · ${String(x.at).slice(0, 10)}`, `Wallet: ${short(x.wallet)}`,
    `Links: ${x.links.length ? x.links.join(" · ") : "none"}`, `Tasks (${x.tasks}):`, ...x.taskLines.slice(0, 6).map((t) => `  ${t}`),
    x.tasks > 6 ? `  …and ${x.tasks - 6} more` : "", `Issue: ${x.url}`, note ? `\n${note}` : ""].filter(Boolean).join("\n");
}
export const reviewRows = (n) => [[{ text: "✅ Approve", callback_data: `a:${n}` }, { text: "✏️ Ask for changes", callback_data: `c:${n}` }], [{ text: "❌ Reject", callback_data: `r:${n}` }]];
export const undoRow = (n, prev, now) => [{ text: "↩️ Undo (10 min)", callback_data: `u:${n}:${CODE[prev] || "p"}:${Math.floor(now).toString(36)}` }];
export function parseData(d) {
  const m = /^([acru]):(\d{1,7})(?::([pcar]):([0-9a-z]{1,8}))?$/.exec(d || "");
  return m && { act: m[1], n: Number(m[2]), prev: m[3] ? STATUS[m[3]] : null, at: m[4] ? parseInt(m[4], 36) : null };
}
export const statusOf = (labels) => ["rejected", "approved", "changes-requested"].find((l) => labels.includes(l)) || "pending";
export const nextLabels = (labels, status) => [...labels.filter((l) => !Object.values(STATUS).includes(l)), status];

// ---- GitHub ----
async function gh(path, method = "GET", body) {
  const t = process.env.ZB_GITHUB_TOKEN;
  if (!t) throw new Error("ZB_GITHUB_TOKEN is not set in Vercel");
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { method, cache: "no-store", body: body ? JSON.stringify(body) : undefined,
    headers: { authorization: `Bearer ${t}`, accept: "application/vnd.github+json", "user-agent": "zerobots-ops", ...(body ? { "content-type": "application/json" } : {}) } });
  if (r.status === 422 && path === "/labels") return null; // label already there
  if (!r.ok) throw new Error(`GitHub ${method} ${path} answered ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}
const issue = async (n) => { const i = await gh(`/issues/${n}`); return { i, x: parseIssue(i) }; };
const setStatus = (x, status) => gh(`/issues/${x.n}/labels`, "PUT", { labels: nextLabels(x.labels, status) });
const comment = (n, body) => gh(`/issues/${n}/comments`, "POST", { body });
export async function opsConfig() {
  const l = await gh(`/issues?labels=ops-config&state=all&per_page=1`);
  const i = l?.[0];
  if (!i) return { issue: null, cfg: {} };
  try { return { issue: i.number, cfg: JSON.parse((i.body || "").match(/```json\n([\s\S]*?)\n```/)?.[1] || "{}") }; } catch { return { issue: i.number, cfg: {} }; }
}
async function saveConfig(issueNo, cfg) {
  const body = `Settings for the ZeroBots Ops bot in Telegram. Written by the bot: please do not edit or close.\n\n\`\`\`json\n${JSON.stringify(cfg)}\n\`\`\``;
  if (issueNo) return gh(`/issues/${issueNo}`, "PATCH", { body });
  return gh("/issues", "POST", { title: "Ops bot settings (written by the bot, do not close)", body, labels: ["ops-config"] });
}

// ---- Telegram helpers ----
const post = (api, cfg, topic, text, rows) => api("sendMessage", { chat_id: cfg.chat, ...(cfg.topics?.[topic] ? { message_thread_id: cfg.topics[topic] } : {}), text,
  link_preview_options: { is_disabled: true }, ...(rows ? { reply_markup: { inline_keyboard: rows } } : {}) });
const say = (api, m, text) => api("sendMessage", { chat_id: m.chat.id, ...(m.is_topic_message ? { message_thread_id: m.message_thread_id } : {}), text, reply_to_message_id: m.message_id });

// /setup (owner only, in the Ops group): creates the 5 topics, the GitHub labels and the settings issue, then posts open requests.
export async function setup(m, api) {
  if (!isAdmin(m.from?.id)) return say(api, m, `Only the ZeroBots owner can run /setup. ${ADMIN() ? "ADMIN_USER_ID in Vercel is a different number than" : "ADMIN_USER_ID is not set in this deployment (add it, then Redeploy) for"} your user id ${m.from?.id}.`);
  if (!process.env.ZB_GITHUB_TOKEN) return say(api, m, "Almost: ZB_GITHUB_TOKEN is not set in Vercel yet. Add it, redeploy, then send /setup again.");
  const chat = (await api("getChat", { chat_id: m.chat.id })).result;
  if (!chat?.is_forum) return say(api, m, "Please turn on Topics first: group name → Edit → Topics → on. Then send /setup again.");
  const { issue: no, cfg: old } = await opsConfig();
  const cfg = { ...old, chat: m.chat.id, topics: old.chat === m.chat.id ? { ...(old.topics || {}) } : {} };
  for (const [k, name, icon_color] of TOPICS) {
    if (cfg.topics[k]) continue;
    const r = await api("createForumTopic", { chat_id: m.chat.id, name, icon_color });
    if (!r.ok) return say(api, m, `I could not create the "${name}" topic. Make me an admin with "Manage topics", then send /setup again.`);
    cfg.topics[k] = r.result.message_thread_id;
  }
  for (const name of ["campaign", ...Object.values(STATUS), "carded", "onchain-done", "ops-config"]) await gh("/labels", "POST", { name, color: "C6FF3D" });
  await saveConfig(no, cfg);
  const n = await sync(api, cfg);
  return say(api, m, `✅ Ops console ready: ${TOPICS.map((t) => t[1]).join(" · ")}.\n${n} request(s) posted to Requests. Only you (user id ${ADMIN()}) can press the buttons.`);
}

// Posts a card for every open campaign issue without one, and closes the loop for approved requests that are now on-chain.
export async function sync(api, cfg) {
  const list = ((await gh(`/issues?labels=campaign&state=open&per_page=50`)) || []).filter((i) => !i.pull_request).map(parseIssue);
  let n = 0;
  for (const x of list) {
    if (!x.labels.includes("carded")) {
      const st = statusOf(x.labels);
      const r = await post(api, cfg, TOPIC_OF[st], cardText(x, st === "pending" ? "" : `Status: ${st}`), reviewRows(x.n));
      if (r.ok) { await gh(`/issues/${x.n}/labels`, "POST", { labels: ["carded", ...(x.labels.some((l) => Object.values(STATUS).includes(l)) ? [] : ["pending"])] }); n++; }
    }
    if (x.labels.includes("approved") && !x.onchainDone && x.wallet) {
      const on = await client.readContract({ address: ADDR.registry, abi: creatorAbi, functionName: "isCreator", args: [x.wallet] }).catch(() => false);
      if (on) {
        await gh(`/issues/${x.n}/labels`, "POST", { labels: ["onchain-done"] });
        await comment(x.n, "🟢 Done: your wallet can now create campaigns on BNB Chain. Open https://zerobots.network/create, connect the same wallet and send your campaign.");
        await gh(`/issues/${x.n}`, "PATCH", { state: "closed", state_reason: "completed" });
        await post(api, cfg, "approved", `🟢 On-chain done: ${x.project} (${short(x.wallet)}) can now create campaigns.\nIssue: ${x.url}`);
      }
    }
  }
  return n;
}

// Inline buttons on a card. Only the owner's Telegram account may press them.
export async function callback(cq, api, now = Date.now() / 1000) {
  const ans = (text, alert = false) => api("answerCallbackQuery", { callback_query_id: cq.id, text, show_alert: alert });
  if (!isAdmin(cq.from?.id)) return ans("Admins only", true);
  const d = parseData(cq.data), msg = cq.message;
  if (!d || !msg) return ans("Unknown button");
  const { cfg } = await opsConfig();
  if (!cfg.chat) return ans("Run /setup in the Ops group first", true);
  const { x } = await issue(d.n);
  const cur = statusOf(x.labels), card = { chat_id: msg.chat.id, message_id: msg.message_id };
  if (d.act === "a") {
    await setStatus(x, "approved");
    await comment(x.n, "✅ Approved by the ZeroBots team. The owner now enables your wallet on BNB Chain (one transaction). You will get a note here when it is done.");
    await api("deleteMessage", card);
    const how = x.wallet ? `✅ Approved. On-chain step on the PC: double-click "ZeroBots approve queue.cmd" (Desktop\\ZeroBots), or run:\n${approveCmd(x.wallet)}` : "✅ Approved, but the request has no wallet: ask them to add it on the GitHub issue.";
    await post(api, cfg, "approved", cardText(x, how), [undoRow(x.n, cur, now)]);
    return ans("Approved");
  }
  if (d.act === "c") {
    await api("sendMessage", { chat_id: msg.chat.id, ...(msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {}), reply_to_message_id: msg.message_id,
      text: `✏️ Changes for request #${x.n} · card ${msg.message_id}\nReply to this message with one line: what should ${x.project} change?`,
      reply_markup: { force_reply: true, input_field_placeholder: "What should they change?" } });
    return ans("Reply with one line");
  }
  if (d.act === "r") {
    await setStatus(x, "rejected");
    await comment(x.n, "Thank you for applying. The ZeroBots team did not approve this campaign this time.");
    await gh(`/issues/${x.n}`, "PATCH", { state: "closed", state_reason: "not_planned" });
    await api("editMessageText", { ...card, text: cardText(x, "❌ Rejected"), link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [undoRow(x.n, cur, now)] } });
    return ans("Rejected");
  }
  // Undo: within 10 minutes, back to the previous state and topic.
  if (now - d.at > UNDO_SECS) { await api("editMessageReplyMarkup", { ...card, reply_markup: { inline_keyboard: [] } }); return ans("Undo expired (10 minutes)", true); }
  if (x.onchainDone) return ans("Already enabled on-chain: undo needs the owner's setCreator(wallet, false) on the PC.", true);
  await setStatus(x, d.prev);
  if (!x.open) await gh(`/issues/${x.n}`, "PATCH", { state: "open" });
  await comment(x.n, "↩️ The last decision was undone. This request is back in review.");
  await api("deleteMessage", card);
  await post(api, cfg, TOPIC_OF[d.prev] || "requests", cardText({ ...x, labels: nextLabels(x.labels, d.prev) }, d.prev === "pending" ? "↩️ Back in review" : `↩️ Back to: ${d.prev}`), reviewRows(x.n));
  return ans("Undone");
}

// The owner's one-line reason, sent as a reply to the "Changes for request #N" prompt.
export async function reply(m, api, now = Date.now() / 1000) {
  const k = ASK_RE.exec(m.reply_to_message?.text || "");
  if (!k || !isAdmin(m.from?.id)) return false;
  const reason = (m.text || "").trim().slice(0, 300);
  if (!reason) return true;
  const { cfg } = await opsConfig();
  const { x } = await issue(Number(k[1]));
  const cur = statusOf(x.labels);
  await setStatus(x, "changes-requested");
  await comment(x.n, `✏️ The ZeroBots team asks for a change: ${reason}\n\nPlease edit this issue (or reply here) and we will look again.`);
  for (const id of [Number(k[2]), m.reply_to_message.message_id, m.message_id]) await api("deleteMessage", { chat_id: m.chat.id, message_id: id });
  await post(api, cfg, "changes", cardText(x, `✏️ Asked for changes: ${reason}`), [...reviewRows(x.n), undoRow(x.n, cur, now)]);
  return true;
}

// Called from GitHub Actions (new issue, smoke check every 3 h) via GET /api/ops?tick=1. Idempotent: cards once (label "carded"),
// stats once per UTC day, one alert per failed smoke run (both remembered in the settings issue).
export async function tick(api, { run } = {}, statsFn) {
  const { issue: no, cfg } = await opsConfig();
  if (!cfg.chat) return { ok: false, reason: "not set up: send /setup in the Ops group" };
  const out = { ok: true, cards: await sync(api, cfg) };
  let dirty = false;
  const day = new Date().toISOString().slice(0, 10);
  if (cfg.statsDay !== day && statsFn) {
    const s = await statsFn();
    const open = ((await gh(`/issues?labels=campaign&state=open&per_page=50`)) || []).map(parseIssue);
    const text = s ? [`📊 Daily stats · ${day}`, `Human Pass holders (Agent ID): ${s.agentIdWallets}`, ...Object.entries(s.txs).map(([k, v]) => `${k}: ${v}`),
      `Bots blocked: ${s.blocked}`, `Campaigns: ${s.campaigns}`, s.season0 != null ? `Season 0: ${s.season0}/100` : "", s.zbtestClaims != null ? `ZBTEST claims: ${s.zbtestClaims}` : "",
      `Requests waiting: ${open.filter((x) => statusOf(x.labels) === "pending").length}`].filter(Boolean).join("\n") : "📊 Daily stats: the chain did not answer this time.";
    await post(api, cfg, s ? "stats" : "bugs", text);
    cfg.statsDay = day; dirty = true;
  }
  if (run && /^\d{1,12}$/.test(String(run)) && cfg.lastRun !== String(run)) {
    const jobs = (await gh(`/actions/runs/${run}/jobs`).catch(() => null))?.jobs || [];
    const failed = jobs.flatMap((j) => (j.steps || []).filter((s) => s.conclusion === "failure").map((s) => `${j.name}: ${s.name}`));
    if (failed.length) await post(api, cfg, "bugs", `🚨 Site check failed\n${failed.slice(0, 5).join("\n")}\nhttps://github.com/${REPO}/actions/runs/${run}`);
    cfg.lastRun = String(run); dirty = true; out.failed = failed.length;
  }
  if (dirty) await saveConfig(no, cfg);
  return out;
}
