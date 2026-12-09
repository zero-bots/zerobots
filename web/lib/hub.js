// Daily Hub: today's ZeroBots steps + gas-only daily check-ins on other Agent ID apps, as ONE message for Binance AI Pro.
// Off-chain convenience only: each partner call is its own step with its own preview and confirmation. Checks per partner: /daily-hub.json
import { SITE } from "./chain";
import { code } from "./contracts";

// Full checksummed addresses only: a shortened 0xa924…0753 next to the full one made Binance AI Pro refuse to "substitute a
// similar-looking address" (owner 2026-12-09). Each step carries its exact preview command.
const unshort = (t) => String(t).replace(/\s*0x[0-9a-fA-F]{3,6}…[0-9a-fA-F]{3,6}/g, "");

export const BATCH = 5; // steps per message: long messages get cut off or lose the thread in the AI chat

// part = { i, of, from, total } when the run is split into batches (1-based); steps keep their numbers across batches.
export function hubMessage(zbSteps = [], partners = [], addr = "", part = null) {
  const steps = [
    ...zbSteps.map((s) => ({ line: unshort(s.line || s.summary), verified: s.verified || code(s.to), to: s.to, data: s.data })),
    ...partners.map((p) => ({ line: `${p.name} (another team's app, not ZeroBots) · ${p.fn} · ${p.what} · value 0, no token approval`, verified: code(p.contract), to: p.contract, data: p.data })),
  ];
  if (!steps.length) return "";
  const from = part?.from || 1, last = from + steps.length - 1, total = part?.total || last;
  const nums = steps.length > 1 ? `steps ${from}–${last}` : `step ${from}`;
  const me = addr || "<my Agentic Wallet address>";
  return [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56). ${part && part.of > 1 ? `Daily Hub batch ${part.i} of ${part.of} (${nums}). This chat is only for this batch. ` : ""}Run these ${steps.length} daily steps in this order, one at a time.`,
    ...(addr ? [`These steps were prepared for wallet ${addr}. If my Agentic Wallet has a different address, STOP and tell me to sign in to ${SITE}/app with that wallet first.`] : []),
    `Before step ${from}: run baw wallet settings --json (Developer Mode must be on) and baw wallet tx-lock --binanceChainId 56 --json (must be UNLOCKED). If either is not, tell me what to do in the Binance App and stop.`,
    `Every contract address is given in full below, next to its call: use exactly the "To" address of each step. I confirm these addresses by sending this message.`,
    `For each step, in order: 1) run that step's Preview command exactly as written; 2) if the preview fails (already done today, paused, or the app's pool is empty), say "Step N skipped: <reason>" in one line and go on to the next step without asking; 3) otherwise show one short line: step, app and action, parsedTx, value, risks, authorityChanges; 4) get my confirmation for that one step, then run baw contract-call execute --requestId <requestId from that preview> --json.`,
    `Confirmation: one per step, never bundled. If this chat shows a confirmation card for the step, that card is my confirmation: do not also ask in text. If there is no card, ask only "Execute step N: <app action> (value 0, no approval)? yes/no" and execute only after I reply yes. Do not ask anything else between steps: after a step succeeds or is skipped, go straight to the next step's preview.`,
    `Stop and tell me if any preview shows a value above 0, a token approval or any authorityChanges. Stop at the first failed execute and tell me why.`,
    `After each execute, if no card or result comes back, tell me: "No card? Type 'retry N' to re-preview and re-send step N, or 'skip N' to move on." For retry N: run baw wallet tx-lock --binanceChainId 56 --json first and tell me about any pending item, then run the step's Preview command again (an old preview can expire) and confirm again before execute.`,
    `If I type 'continue from step N', go back to step N and carry on from there with a fresh preview. If interrupted, reply 'continue Daily Hub' and resume from the first step not yet confirmed on-chain.`,
    `If any step fails because my wallet does not have enough BNB for gas, STOP there: tell me how much BNB to add to my Agentic Wallet and do not simulate the remaining steps.`,
    ``,
    ...steps.map((s, i) => `Step ${from + i} — ${s.line}\n   To: ${s.to}\n   Data: ${s.data}\n   Preview: baw contract-call preview --binanceChainId 56 --from ${me} --to ${s.to} --value 0 --inputData ${s.data} --json\n   Verified source: ${s.verified}`),
    ``,
    `ZeroBots contracts: ${SITE}/contracts. Partner steps are other teams' apps with verified source on BscScan; what we checked for each: ${SITE}/daily-hub.json`,
    `When done, reply with the transaction hashes.${part && part.i < part.of ? ` Then tell me: "Batch ${part.i} done. Start a new chat in Binance AI Pro, then tap \"Copy next ${Math.min(BATCH, total - last)} (${last + 1}–${Math.min(last + BATCH, total)})\" in ZeroBots and paste it there." Do not run any more steps in this chat.` : ""} Guide: ${SITE}/skill.md`,
  ].join("\n");
}

// One partner quest action (from lib/partnerSteps via /api/partner-step), in the same per-step shape as the Daily Hub.
export function partnerMessage(st, addr = "") {
  const me = addr || "<my Agentic Wallet address>";
  const valueWei = st.value || "0", pays = valueWei !== "0";
  const preview = st.data ? `baw contract-call preview --binanceChainId 56 --from ${me} --to ${st.to} --value ${valueWei} --inputData ${st.data} --json` : `baw contract-call preview --binanceChainId 56 --from ${me} --to ${st.to} --value 0 --inputData <enter(room, pass) encoded with the values I give you> --json`;
  return [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56). One partner quest step for ZeroBots: ${st.name} is another team's app, not ZeroBots (${st.site}).`,
    ...(addr ? [`Prepared for wallet ${addr}. If my Agentic Wallet has a different address, STOP and tell me.`] : []),
    `First run baw wallet settings --json (Developer Mode must be on) and baw wallet tx-lock --binanceChainId 56 --json (must be UNLOCKED). If either is not, tell me what to do in the Binance App and stop.`,
    `The contract address is given in full below: use exactly this "To" address. I confirm it by sending this message. ZeroBots lists it with what we checked: ${SITE}/contracts.json (partners).`,
    `Run the Preview command exactly as written, then show me one short line: app and action, parsedTx, value, risks, authorityChanges. If the preview fails, tell me why and stop.`,
    `Confirmation: if this chat shows a confirmation card, that card is my confirmation; otherwise ask only "Execute: ${st.name} ${st.call.split("(")[0]} (value ${st.bnb} BNB${pays ? ", my own BNB to the partner app" : ""}, no approval)? yes/no". Then run baw contract-call execute --requestId <requestId from that preview> --json.`,
    `Stop and tell me if the preview shows a value other than ${st.bnb} BNB, a token approval or any authorityChanges.`,
    ``,
    `Step — ${st.name} · ${st.call}${st.note ? ` · ${st.note}` : ""}`,
    `   To: ${st.to}`,
    ...(st.data ? [`   Data: ${st.data}`] : []),
    `   Value: ${valueWei} wei (${st.bnb} BNB)`,
    `   Preview: ${preview}`,
    ``,
    `When done, reply with the transaction hash. ZeroBots finds it on BNB Chain by itself.`,
  ].join("\n");
}
