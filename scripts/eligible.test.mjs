// node scripts/eligible.test.mjs: checks the task pre-check rules in web/lib/eligible.js (same rules as QuestRegistry.completeTask).
import assert from "node:assert/strict";
import { judge, streakGap, revertName } from "../web/lib/eligible.js";
import { encodeErrorResult, parseAbi } from "../web/node_modules/viem/_esm/index.js";

const noon = 20000 * 86400 + 43200; // a UTC noon: 12 h to the next check-in
const streak = { type: "CHECKIN_STREAK", amount: "3" };
const base = { done: false, human: true, active: true, now: noon };

// the owner's case: longest 1, checked in today, 3-day task -> not eligible, 2 more check-ins, earliest in 12 h + 1 day
let r = judge(streak, { ...base, longest: 1, current: 1, today: true });
assert.equal(r.eligible, false); assert.equal(r.reason, "RequirementNotMet");
assert.equal(r.detail, "streak 1/3 · 2 more daily check-ins"); assert.equal(r.retryAfter, 43200 + 86400);
// streak alive from yesterday, not yet today: check in today + tomorrow -> earliest at next midnight
assert.equal(streakGap({ longest: 1, current: 1, today: false, amount: 3n, now: noon }).retryAfter, 43200);
// one check-in short and not done today: can finish right now
assert.equal(streakGap({ longest: 2, current: 2, today: false, amount: 3n, now: noon }).retryAfter, 0);
// reached
assert.deepEqual(judge(streak, { ...base, longest: 3, current: 0, today: false }), { eligible: true });
assert.equal(judge(streak, { ...base, done: true }).reason, "AlreadyCompleted");
assert.equal(judge(streak, { ...base, human: false, longest: 9 }).reason, "NotHuman");
assert.equal(judge({ type: "HOLD_EXTERNAL_NFT", amount: "0", target: "0x" + "1".repeat(40) }, { ...base, balance: 0n }).reason, "RequirementNotMet");
assert.equal(judge({ type: "HOLD_EXTERNAL_NFT", amount: "0", target: "0x" + "1".repeat(40) }, { ...base, balance: 1n }).eligible, true);
assert.equal(judge({ type: "HOLD_TOKEN", amount: "5", target: "0x" + "1".repeat(40) }, { ...base, balance: 4n }).eligible, false);
assert.equal(judge({ type: "CONTRACT_CALL", amount: "0" }, base).reason, "NeedsAttestation");
assert.equal(judge({ type: "CONTRACT_CALL", amount: "0" }, { ...base, hasProof: true }).eligible, true);
assert.equal(judge({ type: "HOLD_PASS", amount: "0" }, base).eligible, true);
// revert decoding
const data = encodeErrorResult({ abi: parseAbi(["error RequirementNotMet()"]), errorName: "RequirementNotMet" });
assert.equal(revertName({ data }), "RequirementNotMet");
console.log("eligible: all checks passed");
