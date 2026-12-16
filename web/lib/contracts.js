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
  task: { contract: "QuestRegistry", ...fn("completeTask(uint256,uint256,bytes)", "Claims the points of one quest task (campaignId, taskId, proof). The proof is a ZeroBots attestation for ecosystem tasks, empty otherwise. Value 0, no token approval.") },
  claim: { contract: "QuestRegistry", ...fn("claimBadge(uint256)", "Mints the soulbound badge of a finished quest (campaignId). Value 0, no token approval.") },
  zbclaim: { contract: "ZBTestToken", ...fn("claim()", "Claims 1000 ZBTEST once (test token, no value, not for sale). Reverts unless HumanScore.isHuman(your wallet). Value 0, no token approval.") },
};

export const OFFICIAL = [
  { name: "HumanPass", address: ADDR.pass, what: "Soulbound Human Pass. Only a wallet that holds a Binance Agent ID can mint one.", calls: ["mint"], file: "HumanPass.sol" },
  { name: "CheckIn", address: ADDR.checkIn, what: "Daily on-chain check-in and streaks. Re-checks the Agent ID every time.", calls: ["checkin"], file: "CheckIn.sol" },
  { name: "QuestRegistry", address: ADDR.registry, what: "Quests, tasks and points. Ecosystem tasks need proof that your wallet really sent the transaction.", calls: ["task", "claim"], file: "QuestRegistry.sol" },
  { name: "Badges", address: ADDR.badges, what: "Soulbound ERC-1155 badges. Only QuestRegistry can mint them; you never call it directly.", calls: [], file: "Badges.sol" },
  { name: "HumanScore", address: ADDR.score, what: "Public read-only score: isHuman(address) and scoreOf(address) for any dApp. The formula is an on-chain constant.", calls: [], file: "HumanScore.sol" },
  { name: "ZBTestToken", address: "0x98cb7011a1F363DC34F6310a76775De712f3965E", what: "ZBTEST test token: no value, not for sale, no owner. claim() gives 1000 once, only to a wallet HumanScore calls human. A demo of a dApp using our isHuman gate.", calls: ["zbclaim"], file: "ZBTestToken.sol" },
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

// One plain line per step for AI messages: contract, the exact call with named arguments, what it gives.
// ctx (tasks/claims): { campaignName, task: { taskType, label, points, amount } } read from QuestRegistry.
const sh = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const WHY = { 0: "none: the contract checks your check-in streak on-chain itself", 1: "none: the contract checks your Human Pass on-chain itself" };
export function describe(tx, action, { campaignId, taskId, campaignName, task, proof } = {}) {
  const f = FN[action], c = f && OFFICIAL.find((o) => o.name === f.contract);
  if (!c) return tx;
  const name = (n) => (n ? ` "${n}"` : "");
  let call, gives, summary = tx.summary;
  if (action === "mint") { call = "mint()"; gives = "mints your free soulbound Human Pass"; }
  else if (action === "checkin") { call = "checkIn()"; gives = "records today's check-in for your streak"; }
  else if (action === "zbclaim") { call = "claim()"; gives = "gives you 1000 ZBTEST (test token, no value) once"; }
  else if (action === "claim") { call = `claimBadge(campaignId=${campaignId}${name(campaignName)})`; gives = "mints the quest's soulbound badge"; summary = `Claim the badge of ${campaignName || `quest ${campaignId}`}`; }
  else {
    const t = task || {}, p = t.points != null ? `+${t.points} pts` : "points";
    const pr = proof && proof !== "0x" ? `your ZeroBots attestation for that transaction` : WHY[t.taskType] ?? "none";
    const tn = t.taskType === 1 ? " (hold a Human Pass)" : t.taskType === 0 ? ` (${t.amount}-day check-in streak)` : name(t.label); // the on-chain label of pass tasks reads like a mint
    call = `completeTask(campaignId=${campaignId}${name(campaignName)}, taskId=${taskId}${tn}, proof=${pr})`;
    gives = `gives ${p}`;
    summary = t.taskType === 1 ? `Claim ${p} for holding your Human Pass`
      : t.taskType === 0 ? `Claim ${p} for your ${t.amount}-day check-in streak`
      : t.taskType === 4 ? `Claim ${p} for your verified transaction: ${t.label}`
      : t.label ? `Claim ${p}: ${t.label}` : tx.summary;
  }
  return { ...tx, summary, line: `ZeroBots ${c.name} ${sh(c.address)} · ${call} · ${gives}, ${action === "zbclaim" ? "nothing leaves your wallet" : "no tokens move"}`, verified: code(c.address) };
}

// Binance AI Pro's chat input cut a 5,042-character paste (owner 2026-12-09), so its limit is about 5,000:
// every copied message stays at or under 80% of it. It also stops showing confirm cards after about 5 in one chat.
export const MAX_CHARS = 4000, MAX_STEPS = 5;
const noShort = (t) => String(t).replace(/\s*0x[0-9a-fA-F]{3,6}…[0-9a-fA-F]{3,6}/g, ""); // one full address per step only

// The whole message for Binance AI Pro: one block per step (line, To, Data), at most MAX_STEPS and MAX_CHARS;
// the rest is left for the next copy (the steps list refreshes after each on-chain change).
export function stepsMessage(all) {
  const build = (steps) => {
    const one = steps.length === 1, more = all.length - steps.length;
    return [
      `Use my Binance Agentic Wallet on BNB Chain (chain 56). ${one ? "Send this ZeroBots transaction." : `Run these ${steps.length} ZeroBots transactions in this order.`}`,
      `First: baw wallet settings --json (Developer Mode on) and baw wallet tx-lock --binanceChainId 56 --json (UNLOCKED). If not, tell me what to do and stop.`,
      `Stop if any preview shows value above 0, a token approval or authorityChanges. Use only the To addresses below; I confirm them by sending this.`,
      `For each step: run baw contract-call preview, show parsedTx, risks and authorityChanges in one short line, then get my confirmation and run contract-call execute${one ? "" : ", then go to the next"}. One confirmation per step: a confirmation card is my confirmation; with no card, ask "Execute step N? (yes/no)". Value 0 BNB, no token approvals. Keep it short to save my AI credits: one line per step, no summaries, no extra questions.`,
      ``,
      ...steps.map((s, i) => `Step ${i + 1} — ${noShort(s.line || s.summary)}\n   To: ${s.to}\n   Data: ${s.data}`),
      ``,
      `When done, reply with the transaction hash${one ? "" : "es"}.${more ? ` ${more} more step${more > 1 ? "s" : ""} wait: start a new chat in Binance AI Pro and copy again from ZeroBots.` : ""} Contracts: ${SITE}/contracts`,
    ].join("\n");
  };
  let k = Math.min(MAX_STEPS, all.length), m = build(all.slice(0, k));
  while (m.length > MAX_CHARS && k > 1) m = build(all.slice(0, --k));
  return m;
}

// Who is trusted with what (/judges, /security); full list in docs/PERMISSIONS.md.
export const TRUST = [
  ["Owner 0xaA27…9E6C", "Swap the Agent ID gate (setVerifier), create/hide quests, allow creators, rotate the attestation signer, change the badge minter (setMinter: a wrong minter could mint badges, checked live on /security), set the metadata links of the pass and badges (setBaseURI/setURI; not frozen)", "Move or burn passes and badges; mint passes for others; change earned points; touch funds"],
  ["Attestation signer 0xeCeF…15a5", "Sign proofs that a wallet sent a real tx to an ecosystem contract (CONTRACT_CALL only, 1 hour, one tx once)", "Anything else. Key leak worst case: fake ecosystem-task points/badges, no funds at risk; owner rotates it with setAttestationSigner"],
  ["ZeroBots server", "Check txs on-chain, return signed proofs and unsigned transactions", "Sign or send from users' wallets; it never asks for keys"],
  ["Users", "Mint one pass, check in, do quests, claim badges", "Transfer passes or badges; play without an Agent ID"],
];
