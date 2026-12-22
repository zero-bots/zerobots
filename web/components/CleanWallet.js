"use client";
import { useState } from "react";
import { copy } from "../lib/copy";

// Clean wallet: the AI lists the wallet's token approvals with the official baw commands and revokes only the ones the
// player picks, each after a yes. Then /api/clean finds the revoke on BNB Chain and shows "Wallet cleaned ✓".
const msg = (addr) => [
  `Use my Binance Agentic Wallet on BNB Chain (chain 56)${addr ? ` (${addr})` : ""}. Help me clean my wallet:`,
  `1. Run baw approvals list --binanceChainId 56 --json and show me every token approval in a short list (token, spender, unlimited or amount). Point out unlimited ones and spenders you do not recognise.`,
  `2. If I ask about one, run baw approvals detail --binanceChainId 56 --tokenContract <token> --spender <spender> --type <type> --json.`,
  `3. Revoke only the ones I pick: for each, ask "Revoke step N? (yes/no)" and run baw approvals revoke --binanceChainId 56 --tokenContract <token> --spender <spender> --type <type> --json only after I reply yes. Never revoke anything I did not pick.`,
  `4. Tell me the transaction hashes at the end.`,
].join("\n");

export default function CleanWallet({ addr, say }) {
  const [st, setSt] = useState(null); // null | "busy" | result
  const check = async () => {
    setSt("busy");
    try { setSt(await fetch(`/api/clean?address=${addr}`).then((r) => r.json())); } catch { setSt({ error: true }); }
  };
  const doCopy = async () => { if (await copy(msg(addr))) say?.("Copied ✓ Now paste it in Binance AI Pro."); else say?.("Copy blocked by this browser.", true); };
  const done = st && st !== "busy" && st.cleaned;
  return (
    <div className={`card in half cw${done ? " cw-done" : ""}`}>
      <div className="row"><b>Clean wallet</b>{done ? <span className="l xs" style={{ fontWeight: 700 }}>Wallet cleaned ✓</span> : <span className="dim xs">Optional · gas only</span>}</div>
      <p className="mute s" style={{ marginTop: 4 }}>Old token approvals let other apps move your tokens. Your AI lists them, you pick which to revoke, and confirm each one.</p>
      <div className="row cw-b">
        <button type="button" className="btn sm ghost" onClick={doCopy}>Copy for Binance AI Pro</button>
        <button type="button" className="btn sm ghost" onClick={check} disabled={st === "busy"}>{st === "busy" ? "Checking BNB Chain…" : "I revoked one, check"}</button>
      </div>
      {st && st !== "busy" && !done && <p className="dim xs" style={{ marginTop: 8 }}>{st.error || !st.complete ? "Could not check right now. Try again in a minute." : "No revoke found in the last 24 hours on the main tokens (USDT, USDC, BUSD, FDUSD, WBNB, CAKE, ETH, BTCB)."}</p>}
      <p className="dim xs" style={{ marginTop: 8 }}>ZeroBots never asks you for an approval. Revoking is free except gas.</p>
    </div>);
}
