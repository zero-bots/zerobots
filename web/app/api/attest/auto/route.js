// GET /api/attest/auto?address=0x..[&campaign=ID] -> finds the wallet's ecosystem transactions by itself
// (from the ecosystem contracts' own event logs) and returns ready attestations, so nobody has to paste a tx hash.
import { getAddress, isAddress } from "viem";
import { configured, json } from "../../../../lib/chain";
import { limited } from "../../../../lib/ratelimit";
import { autoProofs } from "../../../../lib/attest";

export async function GET(req) {
  if (!configured() || !process.env.ATTESTATION_PK) return json({ error: "attestation service not configured" }, 503);
  if (limited(req, "auto", 12)) return json({ error: "too many requests, wait a minute" }, 429);
  const p = new URL(req.url).searchParams;
  if (!isAddress(p.get("address") || "")) return json({ error: "need address" }, 400);
  const user = getAddress(p.get("address"));
  const c = p.get("campaign");
  try {
    return json({ found: await autoProofs(user, c != null && /^\d+$/.test(c) ? Number(c) : null) });
  } catch (e) {
    return json({ error: "auto-detect unavailable: " + (e.shortMessage || e.message), found: [] }, 200);
  }
}
