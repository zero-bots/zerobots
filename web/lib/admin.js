// Owner admin: who may sign in, the signed-message login, the session cookie and the campaign end changes. Server only.
// Addresses here are public. No key and no password: the wallet signs a free message, the session is an HMAC with LOGIN_SECRET.
import { createHmac, timingSafeEqual } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { isAddressEqual, isAddress, verifyMessage } from "viem";
import { issueNonce, nonceStatus, secret, TTL } from "./login.js";
import { FILE } from "./campaignEnd.js";

// Besides the on-chain owner(). Not every campaign creator: a creator from another project must not end other campaigns.
export const ADMINS = ["0x20fe7700033B57F10e7f56D13BAEAC8b641519A2"];
export const isAdmin = (a, owner) => isAddress(a || "") && [owner, ...ADMINS].some((x) => isAddressEqual(a, x));

const LOGIN_S = 600, SESSION_S = 8 * 3600;
export const COOKIE = "zb_admin";
export const newNonce = () => issueNonce()?.nonce || null;
export const loginMessage = (address, nonce) => `ZeroBots admin sign-in\n\nSite: zerobots.network\nWallet: ${address}\nCode: ${nonce}\n\nThis is free and sends no transaction.`;

// shortcut: used codes live in this process (pm2 runs one); codes from before a restart are refused. Use a shared store if the app ever runs on several.
const BOOT = Date.now() / 1000 - process.uptime(), used = new Map();
export async function login({ address, nonce, signature }, owner, now = Date.now() / 1000, boot = BOOT) {
  if (!isAdmin(address, owner)) return { error: "This wallet is not an admin.", status: 403 };
  const s = nonceStatus(nonce, now), issued = s.expiry - TTL;
  if (!s.expiry || now - issued > LOGIN_S || issued < boot - 60 || used.has(nonce)) return { error: "This sign-in code is no longer valid. Connect again.", status: 401 };
  const ok = await verifyMessage({ address, message: loginMessage(address, nonce), signature }).catch(() => false);
  if (!ok) return { error: "The signature does not match this wallet.", status: 401 };
  if (used.has(nonce)) return { error: "This sign-in code is no longer valid. Connect again.", status: 401 };
  for (const [n, exp] of used) if (exp < now) used.delete(n);
  used.set(nonce, s.expiry);
  return { token: makeSession(address, now) };
}

const mac = (a, exp) => createHmac("sha256", secret()).update(`admin|${a.toLowerCase()}|${exp}`).digest("hex");
export const makeSession = (a, now = Date.now() / 1000) => { const exp = Math.floor(now) + SESSION_S; return `${a}.${exp}.${mac(a, exp)}`; };
// -> the admin's address, or null. The admin list is checked again on every call, so removing a wallet signs it out.
export function sessionOf(token, owner, now = Date.now() / 1000) {
  const m = /^(0x[0-9a-fA-F]{40})\.(\d{1,12})\.([0-9a-f]{64})$/.exec(token || "");
  if (!m || !secret() || Number(m[2]) <= now || !isAdmin(m[1], owner)) return null;
  return timingSafeEqual(Buffer.from(m[3]), Buffer.from(mac(m[1], m[2]))) ? m[1] : null;
}
export const cookie = (token) => `${COOKIE}=${token}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${token ? SESSION_S : 0}`;

// end: "now", a future unix time, or 0 = no early end (also reopens). Throws when the store is unreadable: never overwrite what we can't read.
export function setEnd({ id, end, who, onchainEnd = 0 }, now = Math.floor(Date.now() / 1000)) {
  const chain = Number(onchainEnd), at = end === "now" ? now - 1 : end;
  if (!Number.isSafeInteger(at) || at < 0) return { error: "Pick a valid date and time." };
  if (end !== "now" && at && at <= now) return { error: "Pick a time in the future, or use End now." };
  if (at > now + 10 * 366 * 86400) return { error: "Pick a date within 10 years." };
  if (chain && chain <= now) return { error: "The contract already ended this campaign, so it cannot be changed here." };
  if (chain && at > chain) return { error: "The contract ends this campaign earlier than that." };
  let data = {};
  try { data = JSON.parse(readFileSync(FILE, "utf8")); } catch (e) { if (e.code !== "ENOENT") throw e; }
  const from = data.ends?.[id] ?? null;
  mkdirSync(dirname(FILE), { recursive: true });
  appendFileSync(`${FILE}.log`, JSON.stringify({ at: new Date(now * 1000).toISOString(), wallet: who, campaign: id, from, to: at }) + "\n");
  writeFileSync(`${FILE}.tmp`, JSON.stringify({ ...data, ends: { ...data.ends, [id]: at } }, null, 1));
  renameSync(`${FILE}.tmp`, FILE);
  return { end: at };
}
