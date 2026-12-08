// "Sign in with my AI": view-only identification, no session that can act. Every action is still approved in the Binance app.
// Nonce = issue minute (6 chars) + 3 random chars + 6 chars of HMAC(secret, minute|rand). Stateless: no server or client storage,
// so it works on any serverless instance, in Safari, the PWA and another browser. Valid for 30 minutes from issue.
import { createHash, createHmac, randomBytes } from "node:crypto";

export const TTL = 1800; // seconds
const A = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alike chars
const enc = (buf, n) => Array.from(buf.subarray(0, n), (b) => A[b % A.length]).join("");
const encNum = (x, n) => Array.from({ length: n }, (_, i) => A[Math.floor(x / A.length ** (n - 1 - i)) % A.length]).join("");
const decNum = (s) => [...s].reduce((x, c) => x * A.length + A.indexOf(c), 0);

export const secret = () => process.env.LOGIN_SECRET
  || (process.env.ATTESTATION_PK && createHash("sha256").update("zerobots-login:" + process.env.ATTESTATION_PK).digest("hex"))
  || null;

const tag = (key, m, rand) => enc(createHmac("sha256", key).update(`v2|${m}|${rand}`).digest(), 6);

export function issueNonce(now = Date.now() / 1000, key = secret()) {
  if (!key) return null;
  const m = Math.floor(now / 60), t = encNum(m, 6), rand = enc(randomBytes(3), 3);
  return { nonce: t + rand + tag(key, m, rand), expiry: m * 60 + TTL };
}

// -> { expiry } when the nonce is ours and fresh, else { reason } ("format" | "forged" | "expired" | "future" | "no-secret")
export function nonceStatus(nonce, now = Date.now() / 1000, key = secret()) {
  if (!key) return { reason: "no-secret" };
  if (typeof nonce !== "string" || !/^[a-z2-9]{15}$/.test(nonce)) return { reason: "format" };
  const m = decNum(nonce.slice(0, 6)), rand = nonce.slice(6, 9);
  if (tag(key, m, rand) !== nonce.slice(9)) return { reason: "forged" };
  if (m * 60 > now + 120) return { reason: "future" };
  if (m * 60 + TTL < now) return { reason: "expired" };
  return { expiry: m * 60 + TTL };
}

// -> expiry (unix s) the nonce was issued with, or null when forged / expired
export const checkNonce = (nonce, now, key) => nonceStatus(nonce, now, key).expiry ?? null;

// Owner token (30 days): "<expiry hex>.<hmac>" bound to one address. Given only after a verified signature, so the server
// shows an Agent ID name to its holder and to nobody else (the server API stays owner-only; /app reads names itself in the browser).
export function ownToken(address, now = Date.now() / 1000, key = secret()) {
  if (!key) return null;
  const exp = Math.floor(now) + 30 * 86400;
  return exp.toString(16) + "." + createHmac("sha256", key).update(`own|${address.toLowerCase()}|${exp}`).digest("hex").slice(0, 24);
}
export function ownOk(address, tok, now = Date.now() / 1000, key = secret()) {
  if (!key || typeof tok !== "string" || !/^[0-9a-f]{1,12}\.[0-9a-f]{24}$/.test(tok) || !address) return false;
  const [e, t] = tok.split("."), exp = parseInt(e, 16);
  return exp > now && createHmac("sha256", key).update(`own|${address.toLowerCase()}|${exp}`).digest("hex").slice(0, 24) === t;
}

// EIP-712 typed data the AI signs with `baw sign-message --signType EIP712`.
export function signInTypedData(address, nonce, expiry, chainId = 56) {
  return {
    domain: { name: "ZeroBots", version: "1", chainId },
    types: { SignIn: [{ name: "address", type: "address" }, { name: "nonce", type: "string" }, { name: "expiry", type: "uint256" }] },
    primaryType: "SignIn",
    message: { address, nonce, expiry: String(expiry) },
  };
}
