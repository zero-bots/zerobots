// "Join Telegram" social task, checked by the ZeroBots bot without a database:
// 1. /c/[id] asks /api/tgcheck for a signed start code (campaign + wallet) and opens t.me/zero_bots_bot?start=<code>.
// 2. The bot checks the code, asks Telegram (getChatMember) whether this Telegram user is in the project's public group,
//    and replies with a signed link back to /c/[id]?tg=<wallet>.<expiry>.<sig>.
// 3. The page checks that signature (/api/tgcheck) and shows "Verified by bot" on this device.
// Bonus only: 0 points, never on-chain. shortcut: anyone can ask a code for any wallet, so "verified" means "a Telegram member
// tapped Check for this wallet"; fine for a 0-point bonus, upgrade to an owner-token check if it ever earns points.
import { createHmac } from "node:crypto";
import { secret } from "./login.js";

const mac = (s, key) => createHmac("sha256", key).update(s).digest("hex");
export const START_RE = /^c([0-9a-z]{1,6})_([0-9a-f]{40})_([0-9a-f]{16})$/; // Telegram start payload: max 64 chars of [A-Za-z0-9_-]

export function startCode(cid, wallet, key = secret()) {
  if (!key) return null;
  const w = wallet.toLowerCase().replace(/^0x/, "");
  return `c${Number(cid).toString(36)}_${w}_${mac(`tgstart|${cid}|${w}`, key).slice(0, 16)}`;
}
export function readStart(code, key = secret()) {
  const m = START_RE.exec(code || "");
  if (!m || !key) return null;
  const cid = parseInt(m[1], 36);
  return mac(`tgstart|${cid}|${m[2]}`, key).slice(0, 16) === m[3] ? { cid, wallet: `0x${m[2]}` } : null;
}
// Result token, valid 30 days: "<wallet>.<expiry hex>.<sig>"
export function okToken(cid, wallet, now = Date.now() / 1000, key = secret()) {
  const w = wallet.toLowerCase(), exp = (Math.floor(now) + 30 * 86400).toString(16);
  return `${w}.${exp}.${mac(`tgok|${cid}|${w}|${exp}`, key).slice(0, 24)}`;
}
export function readOk(cid, tok, now = Date.now() / 1000, key = secret()) {
  const m = /^(0x[0-9a-f]{40})\.([0-9a-f]{1,12})\.([0-9a-f]{24})$/.exec(tok || "");
  if (!m || !key || parseInt(m[2], 16) < now) return null;
  return mac(`tgok|${cid}|${m[1]}|${m[2]}`, key).slice(0, 24) === m[3] ? m[1] : null;
}
export const IN_GROUP = ["creator", "administrator", "member"];
