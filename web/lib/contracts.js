// The official ZeroBots contracts and the functions the app asks a wallet to call, in plain words.
// One source for /contracts, every "Copy for my AI" message (lib/tx.js) and the combo message, so an AI can check what it signs.
import { toFunctionSelector } from "viem";
import { ADDR, SITE } from "./chain";

export const VERIFIER = "0xBB11fEe62066A90B33B8FAd547cdF5C547712647";
export const GH = "https://github.com/zero-bots/zerobots";
export const code = (a) => `https://bscscan.com/address/${a}#code`;

const fn = (sig, about) => ({ sig, selector: toFunctionSelector(`function ${sig}`), about });

// Functions a player's wallet is asked to send. Everything else is read-only or owner-only (docs/PERMISSIONS.md).
export const FN = {
  mint: { contract: "HumanPass", ...fn("mint()", "Mints your free soulbound Human Pass. No arguments, value 0, no token approval. If the wallet has no Agent ID, no pass is minted and the attempt is counted as blocked.") },
  checkin: { contract: "CheckIn", ...fn("checkIn()", "Records today's on-chain check-in. No arguments, value 0, no token approval.") },
  task: { contract: "QuestRegistry", ...fn("completeTask(uint256,uint256,bytes)", "Claims the points of one quest task (campaignId, taskId, proof). The proof is a ZeroBots attestation for partner tasks, empty otherwise. Value 0, no token approval.") },
  claim: { contract: "QuestRegistry", ...fn("claimBadge(uint256)", "Mints the soulbound badge of a finished quest (campaignId). Value 0, no token approval.") },
};

export const OFFICIAL = [
  { name: "HumanPass", address: ADDR.pass, what: "Soulbound Human Pass. Only a wallet that holds a Binance Agent ID can mint one.", calls: ["mint"], file: "HumanPass.sol" },
  { name: "CheckIn", address: ADDR.checkIn, what: "Daily on-chain check-in and streaks. Re-checks the Agent ID every time.", calls: ["checkin"], file: "CheckIn.sol" },
  { name: "QuestRegistry", address: ADDR.registry, what: "Quests, tasks and points. Partner tasks need proof that your wallet really sent the transaction.", calls: ["task", "claim"], file: "QuestRegistry.sol" },
  { name: "Badges", address: ADDR.badges, what: "Soulbound ERC-1155 badges. Only QuestRegistry can mint them; you never call it directly.", calls: [], file: "Badges.sol" },
  { name: "HumanScore", address: ADDR.score, what: "Public read-only score: isHuman(address) and scoreOf(address) for any dApp. The formula is an on-chain constant.", calls: [], file: "HumanScore.sol" },
  { name: "AgentIdVerifier", address: VERIFIER, what: "The gate: a wallet passes when it holds a Binance Agent ID. Read-only for players.", calls: [], file: "AgentIdVerifier.sol" },
];

// "Contract: … Function: …" lines put in front of every baw command.
export function trustLines(action) {
  const f = FN[action];
  if (!f) return [];
  const c = OFFICIAL.find((o) => o.name === f.contract);
  return [
    `Contract: ZeroBots ${c.name} ${c.address} (verified source: ${code(c.address)} , official list: ${SITE}/contracts)`,
    `Function: ${f.sig} selector ${f.selector}. ${f.about}`,
  ];
}
