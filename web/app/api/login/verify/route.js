// POST /api/login/verify {address, nonce, sig?} -> { ok, address, verified }
// ok = the nonce is ours and fresh: the app signs in view-only. verified = sig is a valid EIP-712 SignIn by that address
// (EOA, or ERC-1271 / ERC-6492 smart wallet via viem verifyTypedData). A missing or bad sig still signs in view-only.
import { getAddress, isAddress, isHex } from "viem";
import { client, chain, json } from "../../../../lib/chain";
import { limited } from "../../../../lib/ratelimit";
import { checkNonce, signInTypedData } from "../../../../lib/login";

// shortcut: single use is per serverless instance; move to a shared store if replay inside the 10 min window ever matters (it is view-only).
const used = new Set();

export async function POST(req) {
  if (limited(req, "login", 20)) return json({ error: "too many requests, wait a minute" }, 429);
  let body;
  try { body = await req.json(); } catch { return json({ error: "send JSON: {address, nonce, sig?}" }, 400); }
  const { address, nonce, sig } = body || {};
  if (!isAddress(address || "", { strict: true })) return json({ error: "That is not a valid wallet address (checksum failed)." }, 400);
  const expiry = checkNonce(nonce);
  if (!expiry || used.has(nonce)) return json({ error: "This sign-in link has expired or was already used. Copy a new message for your AI." }, 410);
  used.add(nonce); if (used.size > 5000) used.clear();
  const user = getAddress(address);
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
  return json({ ok: true, address: user, verified, note });
}
