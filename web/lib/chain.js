// Server + client chain config. Addresses come from env (set after deploy).
import { createPublicClient, http, fallback, parseAbi, defineChain, decodeAbiParameters } from "viem";
import { bsc, bscTestnet } from "viem/chains";

const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 56);
const localhost = defineChain({
  id: 31337, name: "Hardhat", nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
  rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } },
});
export const chain = CHAIN_ID === 56 ? bsc : CHAIN_ID === 97 ? bscTestnet : localhost;
export const rpcUrl = process.env.RPC_URL || chain.rpcUrls.default.http[0];
// Mainnet reads fail over across public BSC nodes (each retried twice) so one slow node never breaks the site.
const RPCS = CHAIN_ID === 56 ? [...new Set([rpcUrl, "https://bsc-rpc.publicnode.com", "https://bsc-dataseed1.bnbchain.org", "https://bsc-dataseed2.defibit.io"])] : [rpcUrl];
export const client = createPublicClient({ chain, transport: fallback(RPCS.map((u) => http(u, { retryCount: 2, timeout: 8000 }))), batch: { multicall: true } }); // parallel reads go out as one multicall

export const ADDR = {
  pass: process.env.NEXT_PUBLIC_HUMAN_PASS,
  checkIn: process.env.NEXT_PUBLIC_CHECKIN,
  registry: process.env.NEXT_PUBLIC_QUEST_REGISTRY,
  badges: process.env.NEXT_PUBLIC_BADGES,
  score: process.env.NEXT_PUBLIC_HUMAN_SCORE,
  agentId: process.env.NEXT_PUBLIC_AGENT_ID || "0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F",
};

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://zerobots.network";

export const TASK_TYPES = ["CHECKIN_STREAK", "HOLD_PASS", "HOLD_EXTERNAL_NFT", "HOLD_TOKEN", "CONTRACT_CALL"];

export const passAbi = parseAbi([
  "function mint() returns (uint256)",
  "function hasPass(address) view returns (bool)",
  "function passOf(address) view returns (uint256)",
  "function totalMinted() view returns (uint256)",
  "function blockedAttempts() view returns (uint256)",
]);
export const checkInAbi = parseAbi([
  "function checkIn()",
  "function currentStreak(address) view returns (uint256)",
  "function longestStreak(address) view returns (uint256)",
  "function totalDays(address) view returns (uint256)",
  "function checkedInToday(address) view returns (bool)",
  "function totalCheckIns() view returns (uint256)",
]);
export const registryAbi = parseAbi([
  "struct Campaign { address creator; uint64 startTime; uint64 endTime; bool hidden; string name; string metadataURI; }",
  "struct Task { uint8 taskType; address target; uint256 amount; uint32 points; string label; }",
  "function campaignCount() view returns (uint256)",
  "function getCampaign(uint256) view returns (Campaign)",
  "function getTasks(uint256) view returns (Task[])",
  "function completed(uint256,uint256,address) view returns (bool)",
  "function badgeClaimed(uint256,address) view returns (bool)",
  "function campaignBlocked(uint256) view returns (uint256)",
  "function campaignCompletions(uint256) view returns (uint256)",
  "function points(address) view returns (uint256)",
  "function usedTx(bytes32) view returns (bool)",
  "function completeTask(uint256 campaignId, uint256 taskId, bytes proof) returns (bool)",
  "function claimBadge(uint256 campaignId)",
]);
export const scoreAbi = parseAbi([
  "struct Breakdown { bool human; uint256 base; uint256 streak; uint256 badges; uint256 dapps; uint256 days_; uint256 total; }",
  "function isHuman(address) view returns (bool)",
  "function scoreOf(address) view returns (uint256)",
  "function breakdownOf(address) view returns (Breakdown)",
  "function RULES() view returns (string)",
  "function RULES_HASH() view returns (bytes32)",
]);
export const erc721Abi = parseAbi(["function balanceOf(address) view returns (uint256)", "function ownerOf(uint256) view returns (address)"]);

export function configured() {
  return Boolean(ADDR.pass && ADDR.checkIn && ADDR.registry && ADDR.score);
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2), {
    status,
    headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" },
  });
}

export const DEMO_WALLET = "0x7c31435e13391d793452a5f2ddeafcf01ae885b6"; // the public demo wallet (/app?demo=1, videos, screenshots)
// xHuman (human-backed agents) on BNB Chain: read-only badge, ZeroBots deploys nothing for it. null = could not read.
// ZBTEST: our own test token (no value, not for sale). claim() gives 1000 once, only if HumanScore.isHuman(caller).
export const ZBTEST = "0x98cb7011a1F363DC34F6310a76775De712f3965E";
export const zbtestAbi = parseAbi(["function claim()", "function claimed(address) view returns (bool)", "function totalSupply() view returns (uint256)"]);
export const XHUMAN = "0x041EE45770F954419cd1040598ebb64A0a777fb0";
export const xHumanOf = (user) => client.readContract({ address: XHUMAN, abi: parseAbi(["function isVerifiedHuman(address) view returns (bool)"]), functionName: "isVerifiedHuman", args: [user] }).catch(() => null);

// The Agent ID name of a wallet, "" when it has none. The SPACE ID Agent ID contract has no published ABI;
// selector 0xc50a1514 takes an address and returns the holder's name string (checked on mainnet 2026-12-07).
export async function agentNameOf(user) {
  try {
    const r = await client.call({ to: ADDR.agentId, data: "0xc50a1514" + user.slice(2).toLowerCase().padStart(64, "0") });
    return r.data && r.data !== "0x" ? decodeAbiParameters([{ type: "string" }], r.data)[0].slice(0, 40) : "";
  } catch { return ""; }
}
