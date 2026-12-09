"use client";
import { useEffect, useRef, useState } from "react";
import { FAQ, match } from "../lib/helper";
import { useOverlay } from "../lib/overlay";
import "./helper.css";

const TG = "https://t.me/zerobots_chat";
// shortcut: OCR runs in the browser with tesseract.js from jsDelivr (loaded only when a screenshot is picked); bundle it if the CDN becomes a problem.
const OCR = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
const loadOcr = () => window.Tesseract ? Promise.resolve(window.Tesseract) : new Promise((ok, no) => {
  const s = document.createElement("script"); s.src = OCR; s.onload = () => ok(window.Tesseract); s.onerror = no; document.head.appendChild(s);
});

// Screenshot for the support AI: JPG/PNG/WebP under 5 MB, redrawn on a canvas at most 1568 px (drops EXIF), sent as JPEG.
const TYPES = ["image/jpeg", "image/png", "image/webp"];
async function toJpeg(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1568 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return { type: "image/jpeg", data: c.toDataURL("image/jpeg", 0.85).split(",")[1] };
}
// Support AI (/api/helper, lib/ai.js): null while it is off (501), limited (429) or failing; the quick fixes stay as they are.
const askServer = (body) => fetch("/api/helper", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, lang: document.documentElement.lang || "en" }) })
  .then((r) => (r.ok ? r.json() : null)).then((j) => j?.answer || null).catch(() => null);
// AI answers are plain text; turn the URLs in them into links.
const Linked = ({ t }) => t.split(/(https?:\/\/[^\s)]+)/g).map((p, i) => (i % 2 ? <a key={i} href={p} target={p.startsWith("https://zerobots.network") ? undefined : "_blank"} rel="noopener noreferrer">{p.replace(/^https:\/\/zerobots\.network/, "zerobots.network")}</a> : p));

// The support bot's face (same drawing as public/ai-bot.svg): lime circle in light and dark mode.
const AiFace = ({ size }) => <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#C6FF3D" /><g transform="translate(12 11) scale(1.33)"><rect x="4" y="8" width="22" height="17" rx="6" fill="#0B0D10" /><rect x="13.5" y="2" width="3" height="6" fill="#0B0D10" /><circle cx="15" cy="3" r="2.6" fill="#0B0D10" /><rect x="9" y="14" width="4" height="5" rx="1" fill="#C6FF3D" /><rect x="17" y="14" width="4" height="5" rx="1" fill="#C6FF3D" /></g></svg>;

// ZeroBots Helper: a robot button on every page. Quick fixes for common problems, matched from typed text or a screenshot
// (read on this device), plus a short answer from the support AI when ANTHROPIC_API_KEY is set on the server.
export default function Helper() {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(null);
  const [busy, setBusy] = useState("");
  const [ai, setAi] = useState(""); // the support AI's answer
  const [err, setErr] = useState(false); // opened from "My AI showed an error": ask for the error text first
  const inp = useRef(null);
  useOverlay(open, () => setOpen(false));
  useEffect(() => { const o = (e) => { setOpen(true); if (e?.detail?.error) { setErr(true); setTimeout(() => document.querySelector(".hl-in")?.focus(), 80); } }; addEventListener("zb:helper", o); return () => removeEventListener("zb:helper", o); }, []); // opened from the app top bar / menu
  useEffect(() => { if (!open) { setPick(null); setHits(null); setQ(""); setBusy(""); setErr(false); setAi(""); } }, [open]);

  const ask = async (text, image = null) => {
    const m = match(text); setHits(m); setPick(m.length === 1 ? m[0] : null); setAi("");
    setBusy("Thinking…");
    const a = await askServer({ q: text, image });
    setBusy(""); if (a) { setAi(a); setPick(null); }
    return a;
  };
  const shot = async (file) => {
    if (!file) return;
    if (!TYPES.includes(file.type) || file.size > 5e6) { setAi(""); setHits([]); setBusy("Use a JPG, PNG or WebP screenshot under 5 MB."); return; }
    setPick(null); setHits(null); setAi("");
    const img = await toJpeg(file).catch(() => null);
    if (img && (await ask(q, img))) return;
    setBusy("Reading your screenshot on this device…");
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
      <AiFace size={52} />
    </button>
    {open && (<>
      <div className="hl-scrim" onClick={() => setOpen(false)} role="presentation" />
      <div className="hl-panel" role="dialog" aria-modal="true" aria-label="ZeroBots Helper">
        <div className="hl-hd">
          <span className="hl-av"><AiFace size={36} /></span>
          <div><b>ZeroBots Helper</b><small className="dim">Quick fixes · free</small></div>
          <button type="button" className="hl-x" aria-label="Close" onClick={() => setOpen(false)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        </div>
        <div className="hl-body">
          {pick ? (<>
            <button type="button" className="hl-back" onClick={() => { setPick(null); }}>← Back</button>
            <Fix f={pick} />
          </>) : (<>
            <p className="hl-bubble">{err ? "Paste what your AI said (or add a screenshot of it). I’ll show the fix." : "What went wrong? Tap one, type it, or add a screenshot."}</p>
            {ai && <p className="hl-ai" role="status"><Linked t={ai} /><small className="dim">AI answer · may be inaccurate</small></p>}
            {hits && !ai && (hits.length
              ? <div className="hl-hits"><span className="dim xs">Best matches</span>{hits.map((f) => <button type="button" key={f.id} className="hl-chip hit" onClick={() => setPick(f)}>{f.q}</button>)}</div>
              : <p className="hl-none">No match yet. Ask in the ZeroBots Telegram, we reply fast.</p>)}
            <p className="dim xs hl-warn">Never send a screenshot that shows a seed phrase or private key.</p>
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
