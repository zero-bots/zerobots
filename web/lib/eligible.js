// Can this wallet complete this task right now? Same rules as QuestRegistry.completeTask, checked BEFORE a tx is offered,
// so neither the app nor an AI agent ever sends a transaction that reverts (e.g. a 3-day streak task at streak 1).
import { decodeErrorResult, parseAbi } from "viem";

// Every custom error the ZeroBots contracts can revert with (QuestRegistry, CheckIn, HumanPass, Badges).
export const ERRORS_ABI = parseAbi([
  "error NotCreator()", "error BadCampaign()", "error BadTask()", "error NotActive()", "error CampaignIsHidden()",
  "error AlreadyCompleted()", "error RequirementNotMet()", "error InvalidAttestation()", "error AttestationExpired()",
  "error TxAlreadyUsed()", "error NotAllTasksDone()", "error BadgeAlreadyClaimed()", "error TooManyTasks()", "error ZeroAddress()",
  "error NoPass()", "error NotVerified()", "error AlreadyCheckedIn()", "error AlreadyMinted()", "error Soulbound()",
  "error NotMinter()", "error AlreadyHasBadge()", "error NotHuman()", "error AlreadyClaimed()",
]);

// What each reason means for the player (shown in the app, returned by the API, listed in skill.md).
export const REASONS = {
  NotHuman: "This wallet has no Human Pass or no Binance Agent ID. Mint the Human Pass first (needs an Agent ID).",
  NoPass: "Mint your Human Pass first.",
  AlreadyClaimed: "This wallet already claimed its ZBTEST.",
  NotVerified: "This wallet has no Binance Agent ID.",
  AlreadyMinted: "This wallet already has its Human Pass.",
  AlreadyCheckedIn: "Already checked in today. The next check-in opens at 00:00 UTC.",
  AlreadyCompleted: "Done ✓ This task is already completed.",
  RequirementNotMet: "The task's requirement is not met yet.",
  NeedsAttestation: "This task counts a real transaction in an ecosystem app. Do it there, then get the proof from POST /api/attest.",
  InvalidAttestation: "The proof does not match this wallet or task. Get a new one from POST /api/attest.",
  AttestationExpired: "The proof is older than 1 hour. Get a new one from POST /api/attest.",
  TxAlreadyUsed: "That transaction was already used for a task. Each tx counts once.",
  NotActive: "This quest is not running right now.",
  CampaignIsHidden: "This quest is closed.",
  BadCampaign: "There is no quest with this id.",
  BadTask: "There is no task with this id.",
  NotAllTasksDone: "Finish every task of this quest before claiming the badge.",
  BadgeAlreadyClaimed: "The badge of this quest is already claimed.",
};

const DAY = 86400;
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// Streak tasks use longestStreak. Returns how many more daily check-ins are needed and when the task can first succeed.
export function streakGap({ longest, current, today, amount, now = Math.floor(Date.now() / 1000) }) {
  const need = Number(amount) - Number(longest);
  if (need <= 0) return null;
  const left = Number(amount) - Number(current); // check-ins still needed on the current run
  const toMidnight = DAY - (now % DAY);
  // checked in today: next check-in opens at 00:00 UTC; not yet today: one check-in can happen now
  const retryAfter = today ? toMidnight + (left - 1) * DAY : left <= 1 ? 0 : toMidnight + (left - 2) * DAY;
  return { left, retryAfter, detail: `streak ${current}/${amount} · ${left} more daily check-in${left === 1 ? "" : "s"}` };
}

// s = { done, human, longest, current, today, balance (HOLD_* only), active, hasProof }
export function judge(task, s) {
  const no = (reason, detail, retryAfter) => ({ eligible: false, reason, detail: detail || REASONS[reason], ...(retryAfter != null ? { retryAfter } : {}) });
  if (s.active === false) return no("NotActive");
  if (s.done) return no("AlreadyCompleted", "Done ✓");
  if (!s.human) return no("NotHuman", "Mint your Human Pass first");
  const amount = BigInt(task.amount ?? 0);
  if (task.type === "CHECKIN_STREAK") {
    const g = streakGap({ ...s, amount });
    if (g) return no("RequirementNotMet", g.detail, g.retryAfter);
  } else if (task.type === "HOLD_EXTERNAL_NFT") {
    const min = amount === 0n ? 1n : amount;
    if (BigInt(s.balance ?? 0) < min) return no("RequirementNotMet", `Hold ${min} NFT of ${short(task.target)} first`);
  } else if (task.type === "HOLD_TOKEN") {
    if (BigInt(s.balance ?? 0) < amount) return no("RequirementNotMet", `Hold at least ${amount} of token ${short(task.target)} first`);
  } else if (task.type === "CONTRACT_CALL" && !s.hasProof) {
    return no("NeedsAttestation");
  }
  return { eligible: true };
}

// Name of the custom error in a failed eth_call, or null when it was not a contract revert (RPC trouble).
export function revertName(err) {
  const data = err?.walk?.((e) => typeof e?.data === "string" && e.data.startsWith("0x"))?.data
    ?? (typeof err?.data === "string" ? err.data : null);
  if (!data || data === "0x") return /revert/i.test(err?.message || "") ? "Reverted" : null;
  try { return decodeErrorResult({ abi: ERRORS_ABI, data }).errorName; } catch { return "Reverted"; }
}
