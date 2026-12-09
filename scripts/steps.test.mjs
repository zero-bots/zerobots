import { readFileSync } from "fs";
// node scripts/steps.test.mjs: the AI step lines say the real call (web/lib/contracts.js describe + stepsMessage)
import assert from "node:assert/strict";
import { register } from "node:module";
// web/lib uses Next-style imports without ".js": add it for plain node
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, next) { try { return await next(s, c); } catch (e) { if (s.startsWith(".")) return next(s + ".js", c); throw e; } }`));
process.env.NEXT_PUBLIC_QUEST_REGISTRY ||= "0xf8096aE7AF38a20177552a8cf43661A685C7EAF3";
process.env.NEXT_PUBLIC_HUMAN_PASS ||= "0x2D85b9baCEc167f6799250d5E146070470e8C831";
process.env.NEXT_PUBLIC_CHECKIN ||= "0xa924da528090167a66aB5d896e867CF1Df940753";
const { buildTx } = await import("../web/lib/tx.js");
const { stepsMessage } = await import("../web/lib/contracts.js");

const pass = buildTx({ action: "task", campaignId: "0", taskId: "0", ctx: { campaignName: "ZeroBots Genesis", task: { taskType: 1, label: "Mint your Human Pass", points: 50, amount: 0n } } });
assert.equal(pass.summary, "Claim +50 pts for holding your Human Pass");
assert.match(pass.line, /completeTask\(campaignId=0 "ZeroBots Genesis", taskId=0 \(hold a Human Pass\), proof=none: the contract checks your Human Pass on-chain itself\) · gives \+50 pts/);
assert.doesNotMatch(pass.line, /Mint your Human Pass/);
assert.match(pass.verified, /bscscan\.com\/address\/0xf8096aE7AF38a20177552a8cf43661A685C7EAF3#code/);

const streak = buildTx({ action: "task", campaignId: "1", taskId: "2", ctx: { task: { taskType: 0, label: "x", points: 20, amount: 3n } } });
assert.equal(streak.summary, "Claim +20 pts for your 3-day check-in streak");

const bare = buildTx({ action: "task", campaignId: "4", taskId: "1" }); // no chain context: still a clear call, never a mint label
assert.match(bare.line, /completeTask\(campaignId=4, taskId=1, proof=none\)/);

const mint = buildTx({ action: "mint" });
assert.match(mint.line, /^ZeroBots HumanPass 0x2D85…C831 · mint\(\)/);

const m = stepsMessage([mint, pass]);
assert.match(m, /Run these 2 ZeroBots transactions/);
assert.match(m, /Step 2 — ZeroBots QuestRegistry/);
assert.match(m, /Contracts: https:\/\/zerobots\.network\/contracts/); assert.doesNotMatch(m, /0x[0-9a-fA-F]{3,6}…/);
assert.match(m, /get my confirmation and run contract-call execute/); assert.match(m, /One confirmation per step/); // hackathon rule: never skip the user's confirmation
{ const { MAX_CHARS } = await import("../web/lib/contracts.js"); const big = stepsMessage(Array(9).fill(pass)); assert.ok(big.length <= MAX_CHARS); assert.equal((big.match(/^Step \d+ — /gm) || []).length, 5); assert.match(big, /4 more steps wait: start a new chat/); }
assert.doesNotMatch(m, /go straight|don't wait/);
assert.equal((m.match(/   Data: 0x/g) || []).length, 2);
// Daily Hub: one step per partner, each its own preview + confirmation, data = the vetted selector
const { hubMessage } = await import("../web/lib/hub.js");
const hub = JSON.parse(readFileSync(new URL("../web/public/daily-hub.json", import.meta.url), "utf8"));
const { toFunctionSelector } = await import("viem");
// calldata = selector of fn (+ zero-address arg for "checkIn(address(0))")
for (const p of hub.partners) { const f = p.fn.replace("address(0)", "address"); assert.equal(p.data.slice(0, 10), toFunctionSelector("function " + f), p.name); assert.equal(p.data.length, f.endsWith("()") ? 10 : 74, p.name); if (p.data.length > 10) assert.match(p.data.slice(10), /^0{64}$/, p.name); }
const hm = hubMessage([mint], hub.partners.slice(0, 2));
assert.match(hm, /run these 3 steps in order, one at a time/);
assert.match(hm, /one per step, never bundled/);
assert.match(hm, /run its Preview exactly as written/);
assert.match(hm, /A confirmation card is my confirmation: do not also ask in text/); // still one confirmation per execute
assert.match(hm, /Preview: baw contract-call preview --binanceChainId 56 --from <my Agentic Wallet address> --to 0x[0-9a-fA-F]{40} --value 0 --inputData 0x/);
assert.doesNotMatch(hm, /0x[0-9a-fA-F]{3,6}…/); // no shortened addresses: the AI must see one full address per step
assert.equal((hm.match(/   Preview: /g) || []).length, 3);
assert.ok(hm.includes("Execute step N: <action> (value 0, no approval)? yes/no"));
assert.match(hm, /retry N/); assert.match(hm, /skip N/); assert.match(hm, /continue from step N/);
assert.match(hm, /not run by ZeroBots/);
assert.equal((hm.match(/   Preview: baw contract-call preview /g) || []).length, 3);
assert.equal(hubMessage([], []), "");
assert.match(hm, /'continue Daily Hub' resumes with a fresh preview/);
const hb = hubMessage([], hub.partners.slice(0, 2), "", { i: 1, of: 2, from: 1, total: 2 });
const h2 = hubMessage([], hub.partners.slice(0, 5), "", { i: 2, of: 3, from: 6, total: 12 });
assert.match(h2, /batch 2 of 3 \(steps 6–10\)\. This chat is only for this batch\./); assert.match(h2, /Step 6 —/); assert.match(h2, /Copy next" \(from step 11\)/); { const { MAX_CHARS } = await import("../web/lib/hub.js"); for (let i = 0; i + 5 <= hub.partners.length; i += 5) { const t = hubMessage([mint], hub.partners.slice(i, i + 4), "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6", { i: 2, of: 3, from: 6, total: 14 }); assert.ok(t.length <= MAX_CHARS, `batch ${i}: ${t.length} chars`); } } assert.match(h2, /Ask nothing else between steps/); assert.doesNotMatch(h2, /Next batch\?|continue\? yes/i); assert.match(h2, /Start a new chat in Binance AI Pro/); assert.match(h2, /Run no more steps here/); assert.equal((h2.match(/^Step \d+ — /gm) || []).length, 5); assert.doesNotMatch(h2, / of 12/);
assert.match(hb, /Daily Hub, batch 1 of 2 \(steps 1–2\)\. This chat is only for this batch\. Use my Binance Agentic Wallet/);
assert.match(hb, /Batch 1 done\. Start a new chat/);
assert.doesNotMatch(hubMessage([], hub.partners.slice(0, 2), "", { i: 2, of: 2 }), /Start a new chat/);
assert.doesNotMatch(hm, /batch/);
console.log("steps ok");
