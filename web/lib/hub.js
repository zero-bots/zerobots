// Daily Hub: today's ZeroBots steps + gas-only daily check-ins on other Agent ID apps, as ONE message for Binance AI Pro.
// Off-chain convenience only: each partner call is its own step with its own preview and confirmation. Checks per partner: /daily-hub.json
import { SITE } from "./chain";
import { code } from "./contracts";

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export const BATCH = 8; // apps per message: long messages get cut off or lose the thread in the AI chat

// part = { i, of } when the run is split into batches (1-based).
export function hubMessage(zbSteps = [], partners = [], addr = "", part = null) {
  const steps = [
    ...zbSteps.map((s) => ({ line: s.line || s.summary, verified: s.verified || code(s.to), to: s.to, data: s.data })),
    ...partners.map((p) => ({ line: `${p.name} (another team's app, not ZeroBots) ${short(p.contract)} · ${p.fn} · ${p.what} · value 0, no token approval`, verified: code(p.contract), to: p.contract, data: p.data })),
  ];
  if (!steps.length) return "";
  return [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56). ${part && part.of > 1 ? `Daily Hub batch ${part.i} of ${part.of}. ` : ""}Run these ${steps.length} daily steps in this order, one at a time.`,
    ...(addr ? [`These steps were prepared for wallet ${addr}. If my Agentic Wallet has a different address, STOP and tell me to sign in to ${SITE}/app with that wallet first.`] : []),
    `Before step 1: run baw wallet settings --json (Developer Mode must be on) and baw wallet tx-lock --binanceChainId 56 --json (must be UNLOCKED). If either is not, tell me what to do in the Binance App and stop.`,
    `Stop and tell me if any preview shows a value above 0, a token approval or any authorityChanges.`,
    `First run baw contract-call preview for every step, then show me one short table: step, app and action, parsedTx, value, risks, authorityChanges. Skip any step whose preview fails (already done today, paused, or the app's pool is empty) and do not ask about it.`,
    `Then go through the remaining steps in order. For each one ask only \"Execute step N of M: <app action> (value 0, no approval)? yes/no\" with no other explanation, and run contract-call execute only after I reply yes. One confirmation per step: never bundle them. Stop at the first failed execute and tell me why.`,
    `If interrupted, reply 'continue Daily Hub' and resume from the first step not yet confirmed on-chain.`,
    `If any step fails because my wallet does not have enough BNB for gas, STOP there: tell me how much BNB to add to my Agentic Wallet and do not simulate the remaining steps.`,
    `ZeroBots contracts: ${SITE}/contracts. Partner steps are other teams' apps with verified source on BscScan; what we checked for each: ${SITE}/daily-hub.json`,
    ``,
    ...steps.map((s, i) => `Step ${i + 1} — ${s.line}\n   Verified source: ${s.verified}\n   To: ${s.to}\n   Data: ${s.data}`),
    ``,
    `When done, reply with the transaction hashes.${part && part.i < part.of ? ` Then tell me to tap "Copy next batch" in ZeroBots for batch ${part.i + 1} of ${part.of}.` : ""} Guide: ${SITE}/skill.md`,
  ].join("\n");
}
