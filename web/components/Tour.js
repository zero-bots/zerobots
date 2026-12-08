"use client";
// First visit to /app: three steps of how playing works (Developer Mode → Copy for my AI → paste in Binance AI Pro, say yes).
// Shown once per device (zb.tour), closable at any step; ?tour=1 or the Helper's "Show the 3-step tour" opens it again.
// Not shown to automated browsers (QA screenshots) unless ?tour=1.
import { useEffect, useState } from "react";
import { useOverlay } from "../lib/overlay";
import "./tour.css";

const STEPS = [
  ["1", "Turn on Developer Mode", "Binance app → Agentic Wallet → Settings → Developer Mode. Your AI needs it to send ZeroBots transactions. Once is enough."],
  ["2", "Tap “Copy for my AI”", "Every task has this button. It copies one checked message: the ZeroBots contract, the exact call, value 0 BNB, no approvals."],
  ["3", "Paste it in Binance AI Pro and say yes", "Your AI shows a preview first. Check it, reply yes, and the page sees the transaction on BNB Chain by itself. Only gas is paid."],
];

export default function Tour() {
  const [i, setI] = useState(-1); // -1 closed
  const close = () => { setI(-1); try { localStorage.setItem("zb.tour", "1"); } catch {} };
  useOverlay(i >= 0, close);
  useEffect(() => {
    const force = new URLSearchParams(location.search).get("tour") === "1";
    let seen = true; try { seen = !!localStorage.getItem("zb.tour"); } catch {}
    if (force || (!seen && !navigator.webdriver)) setI(0);
    const o = () => setI(0); addEventListener("zb:tour", o); return () => removeEventListener("zb:tour", o);
  }, []);
  if (i < 0) return null;
  const [n, h, p] = STEPS[i], last = i === STEPS.length - 1;
  return (<>
    <div className="tr-scrim" onClick={close} role="presentation" />
    <div className="tr-box" role="dialog" aria-modal="true" aria-labelledby="tr-h">
      <button type="button" className="tr-x" aria-label="Close the tour" onClick={close}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <span className="tr-k">How to play · step <span data-no-i18n>{n}/{STEPS.length}</span></span>
      <span className="tr-n" aria-hidden="true">{n}</span>
      <h2 id="tr-h">{h}</h2>
      <p>{p}</p>
      <div className="tr-dots" aria-hidden="true">{STEPS.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
      <div className="tr-btns">
        {i > 0 ? <button type="button" className="btn ghost" onClick={() => setI(i - 1)}>Back</button> : <button type="button" className="btn ghost" onClick={close}>Skip</button>}
        <button type="button" className="btn" autoFocus onClick={() => (last ? close() : setI(i + 1))}>{last ? "Got it, let's play" : "Next"}</button>
      </div>
    </div>
  </>);
}
