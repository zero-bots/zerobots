// GET /api/login/nonce -> { nonce, expiry, typedData } for "Sign in with my AI" (view-only; see lib/login.js)
import { json, chain } from "../../../../lib/chain";
import { limited } from "../../../../lib/ratelimit";
import { issueNonce, signInTypedData } from "../../../../lib/login";

export const dynamic = "force-dynamic";

export async function GET(req) {
  if (limited(req, "nonce", 30)) return json({ error: "too many requests, wait a minute" }, 429);
  const n = issueNonce();
  if (!n) return json({ error: "sign-in service not configured" }, 503);
  return json({ ...n, validFor: "5-10 minutes, once", typedData: signInTypedData("ADDRESS", n.nonce, n.expiry, chain.id) });
}
