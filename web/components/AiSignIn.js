"use client";
import { useEffect, useState } from "react";
import PasteField, { pickTx } from "./PasteField";
import WherePaste from "./WherePaste";
import { copy as copyClip } from "../lib/copy";

// "Sign in with my AI": the AI replies with a link carrying a signed 30-minute code + the wallet address (+ optional EIP-712 signature).
// View-only identification: no QR, no wallet pairing, no server session that can act. Every action is still approved in the Binance app.

// Reads ?login=&addr=&sig= from a URL or any pasted text -> { nonce, address, sig } or null
export function parseLoginLink(text) {
  const s = String(text || "");
  const nonce = s.match(/[?&]login=([a-z0-9]{0,40})/i)?.[1]; // any code: the server checks it and falls back to sign-in by address
  const address = s.match(/[?&]addr=(0x[0-9a-fA-F]{40})/)?.[1];
  const sig = s.match(/[?&]sig=(0x[0-9a-fA-F]+)/)?.[1];
  return nonce != null && address ? { nonce, address, sig } : null;
}

// -> { ok, address, verified, note } or { error }
// Owner token from a verified sign-in, kept on this device: lets the server show this wallet its own Agent ID name.
export const saveOwn = (address, tok) => { try { localStorage.setItem("zb.own", tok ? JSON.stringify({ a: address.toLowerCase(), t: tok }) : ""); } catch {} };
export function ownTok(address) {
  try { const j = JSON.parse(localStorage.getItem("zb.own") || "null"); return j && address && j.a === address.toLowerCase() ? j.t : ""; } catch { return ""; }
}
// Agent ID name of an address (selector 0xc50a1514(address) -> string), read in the browser through the wallet or BNB Chain's public RPC.
// The wallet answers for the chain it is on: on another chain (Ethereum, opBNB…) its eth_call comes back empty, so BNB Chain's
// public RPC is asked too (owner 2026-12-08: "gm, 0x7C31…" instead of the owner's Agent ID name with the wallet on another network).
export async function walletAgentName(eth, address) {
  const call = { to: "0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F", data: "0xc50a1514" + address.slice(2).toLowerCase().padStart(64, "0") };
  const decode = (hex) => {
    const d = String(hex || "").slice(2), len = parseInt(d.slice(64, 128), 16);
    if (!len) return "";
    const bytes = d.slice(128, 128 + len * 2).match(/../g).map((x) => parseInt(x, 16));
    return new TextDecoder().decode(new Uint8Array(bytes)).slice(0, 40);
  };
  try {
    if (eth && (await eth.request({ method: "eth_chainId" })) === "0x38") { const n = decode(await eth.request({ method: "eth_call", params: [call, "latest"] })); if (n) return n; }
  } catch {}
  try {
    const r = await fetch("https://bsc-dataseed.bnbchain.org", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [call, "latest"] }) });
    return decode((await r.json()).result);
  } catch { return ""; }
}

export async function verifyLogin({ nonce, address, sig }) {
  try {
    const r = await fetch("/api/login/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nonce, address, sig }) });
    const j = await r.json();
    return r.ok ? j : { error: j.error || "Sign-in failed" };
  } catch { return { error: "Network error. Try again." }; }
}

// Default: plain words Binance AI Pro already handles (its own "Sign in Agentic Wallet" / Agent ID check). No signing needed.
function simplePrompt(n) {
  return `Sign in to my Agentic Wallet. Then tell me my Agentic Wallet address on BNB Chain and check that it holds an Agent ID. Reply with this link, with ADDRESS replaced by that address: ${location.origin}/app?login=${n.nonce}&addr=ADDRESS`;
}

// Advanced (Pass tab): EIP-712 proof that the wallet is yours. Optional; login never waits for it.
function verifyPrompt(n, address) {
  const td = JSON.stringify({ ...n.typedData, message: { ...n.typedData.message, address } });
  return [
    `Sign this EIP-712 message with my Agentic Wallet ${address} (baw sign-message --signType EIP712). It is a ZeroBots sign-in proof, not a transaction: nothing is sent and no gas is used.`,
    td,
    `Then reply with this link, with SIGNATURE replaced by the signature: ${location.origin}/app?login=${n.nonce}&addr=${address}&sig=SIGNATURE`,
  ].join("\n");
}

const getNonce = () => fetch("/api/login/nonce", { cache: "no-store" }).then((r) => r.json()).then((j) => (j.nonce ? j : Promise.reject()));

// A code is kept ready (refreshed every 2 min) as the fallback; Copy asks for a brand-new one at the tap.
function useNonce() {
  const [n, setN] = useState(null);
  useEffect(() => {
    let live = true;
    const get = () => getNonce().then((j) => live && setN(j)).catch(() => {});
    get();
    const t = setInterval(get, 2 * 60_000);
    return () => { live = false; clearInterval(t); };
  }, []);
  return [n, setN];
}

// copy(make, n): copies make(fresh code). ClipboardItem takes a promise, so the fetch happens inside the tap (iOS keeps the
// gesture); browsers without it copy with the ready code at once.
function useCopy(say, setN) {
  const [copied, setCopied] = useState(false);
  const copy = async (make, n) => {
    if (!n) return say("Getting a sign-in code, try again in a second", true);
    let ok = false;
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      const text = getNonce().then((j) => { setN(j); return make(j); }).catch(() => make(n));
      try { await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]); ok = true; navigator.vibrate?.(20); } catch {}
    }
    if (!ok) ok = await copyClip(make(n));
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2500); } else say("Copy blocked by the browser. Long-press the message to copy it.", true);
  };
  return [copied, copy];
}

const pickLink = (s) => (parseLoginLink(s) ? s : null);

function LinkPaste({ onLink, say, placeholder }) {
  const [paste, setPaste] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const l = parseLoginLink(paste);
    if (!l) return say("Paste the whole link your AI sent (it starts with zerobots.network/app?login=)", true);
    onLink(l);
  };
  return (
    <form onSubmit={submit} className="ais-paste">
      <PasteField wrapStyle={{ flex: 1, minWidth: 0 }} value={paste} onChange={setPaste} pick={pickLink} onValid={(s) => onLink(parseLoginLink(s))} placeholder={placeholder} aria-label="Link from your AI" />
      <button className="btn ghost sm" disabled={!paste.trim()}>Go</button>
    </form>
  );
}

export function AiSignInCard({ onLink, say, easiest = true }) {
  const [n, setN] = useNonce();
  const [copied, copy] = useCopy(say, setN);
  return (
    <div className="card hero in aisign" style={{ display: "block", animationDelay: ".05s" }}>
      <div className="ais-hd"><span className="ais-ic" aria-hidden="true">🤖</span><div><b style={{ fontSize: 18 }}>Sign in with Binance AI Pro</b>{easiest && <span className="rec">Easiest</span>}</div></div>
      <ol className="ais-steps">
        <li><i>1</i>Copy one message for Binance AI Pro</li>
        <li><i>2</i>Binance AI Pro replies with a sign-in link</li>
        <li><i>3</i>Open the link: you are in</li>
      </ol>
      <WherePaste compact />
      <button type="button" className="btn sm" onClick={() => copy(simplePrompt, n)} disabled={!n} aria-live="polite">{copied ? "Copied ✓ Now paste it in Binance AI Pro" : "Copy for Binance AI Pro"}</button>
      <LinkPaste onLink={onLink} say={say} placeholder="Or paste the link from Binance AI Pro here" />
      <p className="dim xs" style={{ marginTop: 10 }}>View-only sign-in: no QR, no pairing, no keys. The link works for 30 minutes. Every action is still approved by you in the Binance app.</p>
    </div>
  );
}

// Fallback that always works: any tx sent from the Agentic Wallet names the wallet (tx.from).
export function TxSignInCard({ onTx }) {
  const [v, setV] = useState("");
  const go = (e) => { e?.preventDefault(); onTx(pickTx(v) || v); };
  return (
    <div className="card in aisign" style={{ display: "block", animationDelay: ".07s" }}>
      <b>Sign in with a transaction</b>
      <p className="mute s" style={{ marginTop: 4 }}>Paste any transaction your Agentic Wallet sent: your AI&apos;s reply after a step, a tx hash or a BscScan link. We read the sender on BNB Chain.</p>
      <form onSubmit={go} className="ais-paste">
        <PasteField wrapStyle={{ flex: 1, minWidth: 0 }} value={v} onChange={setV} pick={pickTx} onValid={onTx} placeholder="0x… tx hash or BscScan link" aria-label="Transaction hash or BscScan link" />
        <button className="btn ghost sm" disabled={!v.trim()}>Go</button>
      </form>
    </div>
  );
}

// Pass tab: optional EIP-712 proof -> "Verified ✓". Never needed to play.
export function VerifyWalletCard({ addr, verified, onLink, say }) {
  const [n, setN] = useNonce();
  const [copied, copy] = useCopy(say, setN);
  if (verified) return <div className="card in aisign"><b>Wallet verified ✓</b><p className="mute s" style={{ marginTop: 4 }}>This wallet signed a ZeroBots sign-in proof on this device.</p></div>;
  return (
    <div className="card in aisign" style={{ display: "block" }}>
      <b>Verify my wallet <span className="dim xs">(advanced, optional)</span></b>
      <p className="mute s" style={{ marginTop: 4 }}>Ask your AI to sign a free message (no transaction, no gas) to show &quot;Verified ✓&quot;. You can play without it.</p>
      <button type="button" className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => copy((x) => verifyPrompt(x, addr), n)} disabled={!n}>{copied ? "Copied ✓ Now paste it to your AI" : "Copy the verify message"}</button>
      <LinkPaste onLink={onLink} say={say} placeholder="Paste the link with the signature" />
    </div>
  );
}
