// GET /api/hub?address=0x.. -> gas pre-check for the Daily Hub: the wallet's BNB balance, the gas price, and for each
// ecosystem app an eth_estimateGas of its daily call from this wallet (gas units) or why it would fail today (its revert reason).
// Read-only; nothing is signed or sent.
import { getAddress, isAddress, decodeAbiParameters } from "viem";
import { client, json } from "../../../lib/chain";
import { limited } from "../../../lib/ratelimit";
import hub from "../../../public/daily-hub.json";

const GAS_ISSUE = /insufficient funds|gas required exceeds|out of gas/i;
// Custom errors ecosystem apps revert with (selectors from the 4-byte database): plain words, never raw hex.
const ERR = {
  "0xbf5caed1": () => "Already claimed today", // AlreadyClaimedToday(uint256)
  "0xd3d38ea7": () => "Already checked in today", // AlreadyCheckedInToday()
  "0xaf1759c5": () => "Already checked in today", // AlreadyCheckedInToday(address,uint256)
  "0xc1ab61a1": (n) => { // CooldownActive(uint256): a unix time or seconds left
    const t = n > 1_000_000_000n ? Number(n) * 1000 : Date.now() + Number(n) * 1000;
    if (!(t > Date.now()) || t - Date.now() > 7 * 864e5) return "Already done, try again later";
    return `Already done, next at ${new Date(t).toISOString().slice(11, 16)} UTC`;
  },
};
const plain = (hex) => {
  const h = String(hex || "").toLowerCase(), f = ERR[h.slice(0, 10)];
  if (f) { try { return f(BigInt("0x" + (h.slice(10, 74) || "0"))); } catch { return f(0n); } }
  return "The ecosystem contract refused this call today";
};
// Owner 2026-12-08: every partner showed "Can't run right now". The error walk can meet the request's own calldata
// (`data` of the call) before the revert data, and that selector was read as an unknown custom error. Skip the calldata,
// and read Error(string) from the revert data itself so the reason never depends on how the RPC words its message.
const errString = (data) => { try { return /^0x08c379a0/i.test(data || "") ? decodeAbiParameters([{ type: "string" }], "0x" + data.slice(10))[0] : ""; } catch { return ""; } };
const why = (e, calldata = "") => {
  const data = e?.walk?.((x) => typeof x?.data === "string" && /^0x[0-9a-f]{8}/i.test(x.data) && x.data.toLowerCase() !== calldata.toLowerCase())?.data;
  if (data && !/^0x08c379a0/i.test(data)) return plain(data); // custom error; Error(string) keeps its readable reason below
  const r = errString(data) || e?.walk?.((x) => x?.reason)?.reason || e?.reason || (e?.message || "").match(/reverted with reason: (.+?)\.?(\n|$)/)?.[1];
  if (/0x[0-9a-f]{8}/i.test(r || "")) return plain(String(r).match(/0x[0-9a-f]+/i)[0]);
  if (/no miner/i.test(r || "")) return "Needs its free miner NFT first (open Site)";
  if (/already\b.*\btoday|hari ini/i.test(r || "")) return "Already done today";
  if (/paused/i.test(r || "")) return "Ecosystem contract paused";
  if (r) return String(r).replace(/^\w[\w ]{1,22}:\s*/, "").replace(/^./, (c) => c.toUpperCase()).slice(0, 120); // drop a "AgentBoard: " prefix
  const m = e?.shortMessage || e?.message || "";
  return GAS_ISSUE.test(m) ? null : "Not available today";
};

export async function GET(req) {
  if (limited(req, "hub", 30)) return json({ error: "slow down" }, 429);
  const a = new URL(req.url).searchParams.get("address");
  if (!isAddress(a || "")) return json({ error: "need address" }, 400);
  const account = getAddress(a);
  const [balance, gasPrice, apps] = await Promise.all([
    client.getBalance({ address: account }),
    client.getGasPrice(),
    Promise.all(hub.partners.map(async (p) => {
      try { return [p.id, { gas: String(await client.estimateGas({ account, to: p.contract, data: p.data, value: 0n })) }]; }
      catch (e) { const reason = why(e, p.data); return [p.id, reason ? { reason } : { gasIssue: true }]; }
    })),
  ]);
  return json({ balance: String(balance), gasPrice: String(gasPrice), apps: Object.fromEntries(apps) });
}
