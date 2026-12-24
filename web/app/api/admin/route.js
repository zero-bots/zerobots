// Owner admin API. GET: the signed-in admin and every campaign, or { address: null }; ?address=0x.. gives the message to sign.
// POST { action: "login" | "logout" | "end" }. Reads the owner from the contract each time.
import { revalidatePath } from "next/cache";
import { getAddress, isAddress, parseAbi } from "viem";
import { client, ADDR, registryAbi, configured } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";
import { secret } from "../../../lib/login";
import { parseMeta } from "../../../lib/campaign";
import { PARTNERS } from "../../../lib/partners";
import { endOf, isEnded } from "../../../lib/campaignEnd";
import { COOKIE, cookie, isAdmin, login, loginMessage, newNonce, sessionOf, setEnd } from "../../../lib/admin";

export const dynamic = "force-dynamic";
const read = (functionName, args, abi = registryAbi) => client.readContract({ address: ADDR.registry, abi, functionName, args });
const ownerOf = () => read("owner", [], parseAbi(["function owner() view returns (address)"]));
const out = (data, status = 200, token) => Response.json(data, { status, headers: { "cache-control": "private, no-store", "x-robots-tag": "noindex", ...(token == null ? {} : { "set-cookie": cookie(token) }) } });
const who = (req, owner) => sessionOf(req.headers.get("cookie")?.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))?.[1], owner);

async function campaigns() {
  const n = Number(await read("campaignCount"));
  return Promise.all(Array.from({ length: n }, async (_, id) => {
    const [c, tasks] = await Promise.all([read("getCampaign", [BigInt(id)]), read("getTasks", [BigInt(id)])]);
    const p = PARTNERS.filter((x) => x.quest === id), logo = parseMeta(c.metadataURI).logo;
    return { id, name: c.name, tasks: tasks.length, hidden: c.hidden, end: endOf(id, c.endTime), ended: isEnded(id, c.endTime), onchainEnd: Number(c.endTime),
      logo: /^https:\/\//.test(logo || "") ? logo : p.length === 1 && p[0].logo ? `/eco/${p[0].logo}` : "/icon.svg" };
  }));
}
const guard = (req, max) => !configured() || !secret() ? out({ error: "Admin is not set up on this server." }, 503) : limited(req, "admin", max) ? out({ error: "Too many tries. Wait a minute." }, 429) : null;
const down = (e) => { console.error("admin:", e.shortMessage || e.message); return out({ error: "Could not finish. Nothing was changed. Try again." }, 502); };

export async function GET(req) {
  const no = guard(req, 60); if (no) return no;
  try {
    const owner = await ownerOf(), a = new URL(req.url).searchParams.get("address");
    if (a) {
      if (!isAddress(a) || !isAdmin(a, owner)) return out({ error: "This wallet is not an admin." }, 403);
      const nonce = newNonce();
      return out({ nonce, message: loginMessage(getAddress(a), nonce) });
    }
    const me = who(req, owner);
    return out(me ? { address: me, owner: me === owner, campaigns: await campaigns() } : { address: null });
  } catch (e) { return down(e); }
}

export async function POST(req) {
  const no = guard(req, 60); if (no) return no;
  // SameSite=Strict already keeps other sites out; JSON only is the second lock (a cross-site form cannot send it).
  if (!req.headers.get("content-type")?.startsWith("application/json")) return out({ error: "send JSON" }, 415);
  const b = await req.json().catch(() => null);
  try {
    if (b?.action === "logout") return out({ address: null }, 200, "");
    const owner = await ownerOf();
    if (b?.action === "login") {
      if (!isAddress(b.address || "")) return out({ error: "Connect a wallet first." }, 400);
      const r = await login({ address: getAddress(b.address), nonce: b.nonce, signature: b.signature }, owner);
      return r.error ? out({ error: r.error }, r.status) : out({ ok: true }, 200, r.token);
    }
    const me = who(req, owner);
    if (!me) return out({ error: "Sign in again." }, 401);
    if (b?.action !== "end" || !Number.isInteger(b.id) || b.id < 0 || b.id >= Number(await read("campaignCount"))) return out({ error: "Unknown campaign." }, 400);
    const c = await read("getCampaign", [BigInt(b.id)]);
    const r = setEnd({ id: b.id, end: b.end, who: me, onchainEnd: c.endTime });
    if (r.error) return out(r, 400);
    revalidatePath("/"); revalidatePath(`/c/${b.id}`);
    return out({ campaigns: await campaigns() });
  } catch (e) { return down(e); }
}
