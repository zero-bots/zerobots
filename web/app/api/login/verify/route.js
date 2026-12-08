// POST /api/login/verify {address, nonce, sig?} -> { ok, address, verified, byAddress?, note }
// A valid address always signs in view-only (it is public data: the app only shows what is on-chain). A bad or old code is
// not a dead end: we log why and sign in "by address". verified = sig is a valid EIP-712 SignIn by that address
// (EOA, or ERC-1271 / ERC-6492 smart wallet via viem verifyTypedData). A missing or bad sig still signs in view-only.
import { getAddress, isAddress, isHex } from "viem";
import { client, chain, json } from "../../../../lib/chain";
import { limited } from "../../../../lib/ratelimit";
import { nonceStatus, signInTypedData, ownToken } from "../../../../lib/login";

export async function POST(req) {
  if (limited(req, "login", 20)) return json({ error: "too many requests, wait a minute" }, 429);
  let body;
  try { body = await req.json(); } catch { return json({ error: "send JSON: {address, nonce, sig?}" }, 400); }
  const { address, nonce, sig } = body || {};
  if (!isAddress(address || "", { strict: true })) return json({ error: "That is not a valid wallet address (checksum failed)." }, 400);
  const user = getAddress(address);
  const { expiry, reason } = nonceStatus(nonce);
  if (!expiry) {
    console.warn(`login: code ${reason} for ${user.slice(0, 8)}…, signed in by address`);
    return json({ ok: true, address: user, verified: false, byAddress: true, note: "Signed in by address" });
  }
  let verified = false, note = "No signature: signed in view-only.";
  if (sig) {
    if (!isHex(sig)) note = "The signature is not hex: signed in view-only.";
    else {
      const td = signInTypedData(user, nonce, expiry, chain.id);
      try {
        verified = await client.verifyTypedData({ address: user, signature: sig, ...td, message: { ...td.message, expiry: BigInt(expiry) } });
        note = verified ? "Signature checked: this wallet signed the sign-in." : "The signature does not match this wallet: signed in view-only.";
      } catch { note = "Could not check the signature: signed in view-only."; }
    }
  }
  return json({ ok: true, address: user, verified, note, ...(verified ? { own: ownToken(user) } : {}) }); // own: shows the holder their own Agent ID name
}
