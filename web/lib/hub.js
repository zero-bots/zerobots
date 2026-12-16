// Daily Hub: today's ZeroBots steps + gas-only daily check-ins on other Agent ID apps, as ONE message for Binance AI Pro.
// Off-chain convenience only: each partner call is its own step with its own preview and confirmation. Checks per partner: /daily-hub.json
import { SITE } from "./chain";


// Full checksummed addresses only: a shortened 0xa924…0753 next to the full one made Binance AI Pro refuse to "substitute a
// similar-looking address" (owner 2026-12-09). Each step carries its exact preview command.
const unshort = (t) => String(t).replace(/\s*0x[0-9a-fA-F]{3,6}…[0-9a-fA-F]{3,6}/g, "");

export const BATCH = 5; // steps per message: Binance AI Pro stops showing confirm cards after about 5 in one chat
export { MAX_CHARS } from "./contracts";

// part = { i, of, from, total } when the run is split into batches (1-based); steps keep their numbers across batches.
export function hubMessage(zbSteps = [], partners = [], addr = "", part = null) {
  const steps = [
    ...zbSteps.map((s) => ({ line: unshort(s.line || s.summary), to: s.to, data: s.data })),
    ...partners.map((p) => ({ line: `${p.name} (other app) · ${p.fn} · ${p.what}`, to: p.contract, data: p.data })),
  ];
  if (!steps.length) return "";
  const from = part?.from || 1, last = from + steps.length - 1, total = part?.total || last;
  const nums = steps.length > 1 ? `steps ${from}–${last}` : `step ${from}`;
  const me = addr || "<my Agentic Wallet address>";
  return [
    `ZeroBots Daily Hub${part && part.of > 1 ? `, batch ${part.i} of ${part.of} (${nums}). This chat is only for this batch` : ""}. Use my Binance Agentic Wallet on BNB Chain (chain 56) and run these ${steps.length} steps in order, one at a time.`,
    ...(addr ? [`Prepared for wallet ${addr}: if mine differs, STOP and tell me to sign in to ${SITE}/app with it.`] : []),
    `First: baw wallet settings --json (Developer Mode on) and baw wallet tx-lock --binanceChainId 56 --json (UNLOCKED). If not, tell me what to do and stop.`,
    `Each step: run its Preview exactly as written (only the addresses below; I confirm them by sending this). If it fails (done today, paused, pool empty), say "Step N skipped: <reason>" and go on. Else show one line (app, action, value, risks, authorityChanges), then run baw contract-call execute --requestId <requestId> --json after my confirmation.`,
    `Confirmation: one per step, never bundled. A confirmation card is my confirmation: do not also ask in text. No card: ask only "Execute step N: <action> (value 0, no approval)? yes/no". Ask nothing else between steps.`,
    `Keep it short to save my AI credits: one line per step, no summaries, no extra questions.`,
    `Stop if a preview shows value above 0, a token approval or authorityChanges, at the first failed execute, or if BNB for gas runs short (say how much to add).`,
    `No card after execute? Tell me to type 'retry N' (check tx-lock, fresh preview, confirm again) or 'skip N'. 'continue from step N' or 'continue Daily Hub' resumes with a fresh preview.`,
    `Steps marked (other app) are not run by ZeroBots: value 0, no approval (our checks: ${SITE}/daily-hub.json).`,
    ``,
    ...steps.map((s, i) => `Step ${from + i} — ${s.line}\n   Preview: baw contract-call preview --binanceChainId 56 --from ${me} --to ${s.to} --value 0 --inputData ${s.data} --json`),
    ``,
    `When done, reply with the tx hashes.${part && part.i < part.of ? ` Then tell me: "Batch ${part.i} done. Start a new chat in Binance AI Pro, then tap \"Copy next\" (from step ${last + 1}) in ZeroBots and paste it there." Run no more steps here.` : ""} Contracts: ${SITE}/contracts`,
  ].join("\n");
}

// One ecosystem quest action (from lib/partnerSteps via /api/partner-step), in the same per-step shape as the Daily Hub.
export function partnerMessage(st, addr = "") {
  const me = addr || "<my Agentic Wallet address>";
  const valueWei = st.value || "0", pays = valueWei !== "0";
  const preview = st.data ? `baw contract-call preview --binanceChainId 56 --from ${me} --to ${st.to} --value ${valueWei} --inputData ${st.data} --json` : `baw contract-call preview --binanceChainId 56 --from ${me} --to ${st.to} --value 0 --inputData <enter(room, pass) encoded with the values I give you> --json`;
  return [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56). One ecosystem quest step for ZeroBots: ${st.name} is another team's app, not ZeroBots (${st.site}).`,
    ...(addr ? [`Prepared for wallet ${addr}. If my Agentic Wallet has a different address, STOP and tell me.`] : []),
    `First run baw wallet settings --json (Developer Mode must be on) and baw wallet tx-lock --binanceChainId 56 --json (must be UNLOCKED). If either is not, tell me what to do in the Binance App and stop.`,
    `The contract address is given in full below: use exactly this "To" address. I confirm it by sending this message. ZeroBots lists it with what we checked: ${SITE}/contracts.json (partners).`,
    `Run the Preview command exactly as written, then show me one short line: app and action, parsedTx, value, risks, authorityChanges. If the preview fails, tell me why and stop.`,
    `Confirmation: if this chat shows a confirmation card, that card is my confirmation; otherwise ask only "Execute: ${st.name} ${st.call.split("(")[0]} (value ${st.bnb} BNB${pays ? ", my own BNB to the ecosystem app" : ""}, no approval)? yes/no". Then run baw contract-call execute --requestId <requestId from that preview> --json.`,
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
