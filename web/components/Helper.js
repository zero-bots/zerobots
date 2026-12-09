"use client";
import { useEffect, useRef, useState } from "react";
import { FAQ, match } from "../lib/helper";
import { useOverlay } from "../lib/overlay";
import Robot from "./Robot";
import "./helper.css";

const TG = "https://t.me/zerobots_chat";
// shortcut: OCR runs in the browser with tesseract.js from jsDelivr (loaded only when a screenshot is picked); bundle it if the CDN becomes a problem.
const OCR = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
const loadOcr = () => window.Tesseract ? Promise.resolve(window.Tesseract) : new Promise((ok, no) => {
  const s = document.createElement("script"); s.src = OCR; s.onload = () => ok(window.Tesseract); s.onerror = no; document.head.appendChild(s);
});

// ZeroBots Helper: a robot button on every page. Free: quick fixes for common problems, matched from typed text or a
// screenshot (read on this device). No AI model is called; /api/helper stays 501 until a paid model is switched on.
export default function Helper() {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState(false); // opened from "My AI showed an error": ask for the error text first
  const inp = useRef(null);
  useOverlay(open, () => setOpen(false));
  useEffect(() => { const o = (e) => { setOpen(true); if (e?.detail?.error) { setErr(true); setTimeout(() => document.querySelector(".hl-in")?.focus(), 80); } }; addEventListener("zb:helper", o); return () => removeEventListener("zb:helper", o); }, []); // opened from the app top bar / menu
  useEffect(() => { if (!open) { setPick(null); setHits(null); setQ(""); setBusy(""); setErr(false); } }, [open]);

  const ask = (text) => { const m = match(text); setHits(m); setPick(m.length === 1 ? m[0] : null); };
  const shot = async (file) => {
    if (!file) return;
    setBusy("Reading your screenshot on this device…"); setPick(null); setHits(null);
    try {
      const T = await loadOcr();
      const { data } = await T.recognize(file, "eng");
      const text = data?.text || "";
      setQ(text.replace(/\s+/g, " ").trim().slice(0, 300)); ask(text);
    } catch { setHits([]); }
    setBusy("");
  };
  const Fix = ({ f }) => (
    <div className="hl-fix">
      <b>{f.q}</b>
      <ol>{f.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      {f.links.length > 0 && <div className="hl-links">{f.links.map(([h, t]) => <a key={h} className="btn sm" href={h}>{t}</a>)}</div>}
    </div>);

  return (<>
    <button type="button" className={`hl-fab${open ? " on" : ""}`} aria-label="ZeroBots Helper" aria-expanded={open} title="ZeroBots Helper" onClick={() => setOpen(!open)}>
      <Robot size={26} />
    </button>
    {open && (<>
      <div className="hl-scrim" onClick={() => setOpen(false)} role="presentation" />
      <div className="hl-panel" role="dialog" aria-modal="true" aria-label="ZeroBots Helper">
        <div className="hl-hd">
          <span className="hl-av"><Robot size={20} /></span>
          <div><b>ZeroBots Helper</b><small className="dim">Quick fixes · free</small></div>
          <button type="button" className="hl-x" aria-label="Close" onClick={() => setOpen(false)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        </div>
        <div className="hl-body">
          {pick ? (<>
            <button type="button" className="hl-back" onClick={() => { setPick(null); }}>← Back</button>
            <Fix f={pick} />
          </>) : (<>
            <p className="hl-bubble">{err ? "Paste what your AI said (or add a screenshot of it). I’ll show the fix." : "What went wrong? Tap one, type it, or add a screenshot."}</p>
            {hits && (hits.length
              ? <div className="hl-hits"><span className="dim xs">Best matches</span>{hits.map((f) => <button type="button" key={f.id} className="hl-chip hit" onClick={() => setPick(f)}>{f.q}</button>)}</div>
              : <p className="hl-none">No match yet. Ask in the ZeroBots Telegram, we reply fast.</p>)}
            <div className="hl-chips">{FAQ.map((f) => <button type="button" key={f.id} className="hl-chip" onClick={() => setPick(f)}>{f.q}</button>)}</div>
          </>)}
          {busy && <p className="hl-busy" role="status">{busy}</p>}
        </div>
        <form className="hl-ask" onSubmit={(e) => { e.preventDefault(); if (q.trim()) ask(q); }}>
          <label className="hl-up" title="Add a screenshot" aria-label="Add a screenshot">
            <input ref={inp} type="file" accept="image/*" onChange={(e) => shot(e.target.files?.[0])} />
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="11" r="2" /><path d="m21 16-5-5-8 8" /></svg>
          </label>
          <input className="hl-in" value={q} onChange={(e) => setQ(e.target.value)} placeholder={err ? "Paste the error text…" : "Describe the problem…"} aria-label="Describe the problem" maxLength={300} />
          <button className="hl-go" aria-label="Find a fix"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
        </form>
        <div className="hl-foot"><a className="hl-tg" href="/app?tour=1">Show the 3-step tour</a><a className="hl-tg" href={TG} target="_blank" rel="noopener noreferrer">Still stuck? Ask in Telegram ↗</a></div>
      </div>
    </>)}
  </>);
}

// "My AI showed an error": opens the Helper ready for the pasted error text.
export const AiErrorLink = ({ className = "l aierr" }) => <button type="button" className={className} onClick={() => dispatchEvent(new CustomEvent("zb:helper", { detail: { error: true } }))}>My AI showed an error</button>;
