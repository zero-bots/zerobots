// "Sign in with my AI": view-only identification, no session that can act. Every action is still approved in the Binance app.
// Nonce = 3 random chars + 5 chars of HMAC(secret, rand|window). No storage: the HMAC proves we issued it, the 5-min window
// (current or previous one is accepted) makes it expire after 5-10 min.
import { createHash, createHmac, randomBytes } from "node:crypto";

const WIN = 300; // seconds
const A = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alike chars
const enc = (buf, n) => Array.from(buf.subarray(0, n), (b) => A[b % A.length]).join("");

const secret = () => process.env.LOGIN_SECRET
  || (process.env.ATTESTATION_PK && createHash("sha256").update("zerobots-login:" + process.env.ATTESTATION_PK).digest("hex"))
  || null;

const tag = (key, rand, w) => enc(createHmac("sha256", key).update(`${rand}|${w}`).digest(), 5);

export function issueNonce(now = Date.now() / 1000, key = secret()) {
  if (!key) return null;
  const w = Math.floor(now / WIN);
  const rand = enc(randomBytes(3), 3);
  return { nonce: rand + tag(key, rand, w), expiry: (w + 2) * WIN };
}

// -> expiry (unix s) the nonce was issued with, or null when forged / expired
export function checkNonce(nonce, now = Date.now() / 1000, key = secret()) {
  if (!key || typeof nonce !== "string" || !/^[a-z2-9]{8}$/.test(nonce)) return null;
  const w = Math.floor(now / WIN), rand = nonce.slice(0, 3);
  for (const x of [w, w - 1]) if (tag(key, rand, x) === nonce.slice(3)) return (x + 2) * WIN;
  return null;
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
