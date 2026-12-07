"use client";
import { useEffect, useState } from "react";

// "Sign in with my AI": the AI replies with a link carrying a one-time nonce + the wallet address (+ optional EIP-712 signature).
// View-only identification: no QR, no wallet pairing, no server session that can act. Every action is still approved in the Binance app.

// Reads ?login=&addr=&sig= from a URL or any pasted text -> { nonce, address, sig } or null
export function parseLoginLink(text) {
  const s = String(text || "");
  const nonce = s.match(/[?&]login=([a-z2-9]{8})/)?.[1];
  const address = s.match(/[?&]addr=(0x[0-9a-fA-F]{40})/)?.[1];
  const sig = s.match(/[?&]sig=(0x[0-9a-fA-F]+)/)?.[1];
  return nonce && address ? { nonce, address, sig } : null;
}

// -> { ok, address, verified, note } or { error }
export async function verifyLogin({ nonce, address, sig }) {
  try {
    const r = await fetch("/api/login/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nonce, address, sig }) });
    const j = await r.json();
    return r.ok ? j : { error: j.error || "Sign-in failed" };
  } catch { return { error: "Network error. Try again." }; }
}

function promptFor(n) {
  const td = JSON.stringify({ ...n.typedData, message: { ...n.typedData.message, address: "MY_ADDRESS" } });
  return [
    "Sign me in to ZeroBots (view-only: no transaction, nothing to approve).",
    "1. Get my Binance Agentic Wallet address on BNB Chain: baw wallet address --json",
    "2. Optional, proves the wallet is mine: run baw sign-message --signType EIP712 on this typed data, with MY_ADDRESS replaced by my address:",
    td,
    "3. Reply with ONLY this link, ADDRESS replaced by my address. If step 2 worked, add &sig= and the signature at the end:",
    `${location.origin}/app?login=${n.nonce}&addr=ADDRESS`,
  ].join("\n");
}

export function AiSignInCard({ onLink, say }) {
  const [n, setN] = useState(null);
  const [copied, setCopied] = useState(false);
  const [paste, setPaste] = useState("");
  useEffect(() => {
    let live = true;
    const get = () => fetch("/api/login/nonce").then((r) => r.json()).then((j) => live && j.nonce && setN(j)).catch(() => {});
    get();
    const t = setInterval(get, 4 * 60_000); // keep a fresh nonce so Copy works synchronously (iOS needs the tap gesture)
    return () => { live = false; clearInterval(t); };
  }, []);
  const copy = () => {
    if (!n) return say("Getting a sign-in code, try again in a second", true);
    navigator.clipboard?.writeText(promptFor(n)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); }).catch(() => say("Copy failed. Long-press to select instead.", true));
  };
  const submit = (e) => {
    e.preventDefault();
    const l = parseLoginLink(paste);
    if (!l) return say("Paste the whole link your AI sent (it starts with zerobots.network/app?login=)", true);
    onLink(l);
  };
  return (
    <div className="card hero in aisign" style={{ display: "block", animationDelay: ".05s" }}>
      <div className="ais-hd"><span className="ais-ic" aria-hidden="true">🤖</span><div><b style={{ fontSize: 18 }}>Sign in with my AI</b><span className="rec">Easiest</span></div></div>
      <ol className="ais-steps">
        <li><i>1</i>Copy one message for Binance AI Pro</li>
        <li><i>2</i>Your AI replies with a sign-in link</li>
        <li><i>3</i>Open the link: you are in</li>
      </ol>
      <button type="button" className="btn sm" onClick={copy} disabled={!n} aria-live="polite">{copied ? "Copied ✓ Now paste it to your AI" : "Copy for my AI"}</button>
      <form onSubmit={submit} className="ais-paste">
        <input className="inp" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Or paste the link from your AI here" autoComplete="off" spellCheck="false" aria-label="Link from your AI" />
        <button className="btn ghost sm" disabled={!paste.trim()}>Go</button>
      </form>
      <p className="dim xs" style={{ marginTop: 10 }}>View-only sign-in: no QR, no pairing, no keys. The link works once, for 10 minutes. Every action is still approved by you in the Binance app.</p>
    </div>
  );
}
