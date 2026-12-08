"use client";
import { useState } from "react";

// "Try to be a bot": paste any address, the server simulates the Human Pass mint from it (eth_call, nothing is sent).
export default function BotBox() {
  const [v, setV] = useState(""), [r, setR] = useState(null), [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setR(null);
    try { const j = await (await fetch(`/api/botcheck?address=${encodeURIComponent(v.trim())}`)).json(); setR(j); } catch { setR({ error: "Network error. Try again." }); } finally { setBusy(false); }
  };
  return (
    <div className="ep botbox">
      <form onSubmit={go} className="bb-f">
        <input className="bb-i mono" value={v} onChange={(e) => setV(e.target.value)} placeholder="0x… any wallet address" aria-label="Wallet address" spellCheck={false} />
        <button className="btn sm" disabled={busy || !v.trim()}>{busy ? "Simulating…" : "Try to mint"}</button>
      </form>
      {r && <p className={`bb-r ${r.verdict || "error"}`} role="status">{r.error || r.says}</p>}
      <p className="dim xs">A free simulation of <code>HumanPass.mint()</code> from that address (eth_call). No gas, nothing is signed or sent.</p>
    </div>);
}
