"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOverlay } from "../lib/overlay";
import "./qrScan.css";

// Full-screen camera scanner for the player's own Receive QR (public address only; nothing is signed or connected).
// ✕, Cancel, swipe down, Esc and Back close it; the camera is always stopped on close so its light turns off.
// decode(source, w, h) and addrFromQr come from QrAddress.js; onPick is the "Choose screenshot" file handler.
const isIosPwa = () => /iP(hone|ad|od)/.test(navigator.userAgent) && (navigator.standalone || matchMedia("(display-mode: standalone)").matches);

export default function QrScanner({ decode, addrFromQr, onFound, onPick, onClose }) {
  const v = useRef(null), root = useRef(null), drag = useRef(null), track = useRef(null);
  const cb = useRef(onFound); cb.current = onFound;
  const [err, setErr] = useState(""); // "" | "denied" | "none"
  const [torch, setTorch] = useState(null); // null = not supported
  const [hit, setHit] = useState(false);
  const [host, setHost] = useState(null);
  useEffect(() => setHost(document.body), []);
  useOverlay(true, onClose);

  useEffect(() => {
    if (!host) return; // the <video> exists only after the portal host is set
    let stream, t, done = false;
    if (!navigator.mediaDevices?.getUserMedia) { setErr("none"); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => {
      stream = s; if (done) return s.getTracks().forEach((x) => x.stop());
      track.current = s.getVideoTracks()[0];
      if (track.current?.getCapabilities?.().torch) setTorch(false);
      v.current.srcObject = s; v.current.play().catch(() => {});
      const tick = async () => {
        if (done) return;
        const el = v.current;
        if (el?.videoWidth) {
          const a = addrFromQr(await decode(el, el.videoWidth, el.videoHeight).catch(() => null));
          if (a && !done) {
            done = true; navigator.vibrate?.([30, 40, 30]); setHit(true);
            stream.getTracks().forEach((x) => x.stop());
            return setTimeout(() => cb.current(a), 650);
          }
        }
        t = setTimeout(tick, 250);
      };
      tick();
    }).catch((e) => setErr(e?.name === "NotAllowedError" || e?.name === "SecurityError" ? (isIosPwa() ? "none" : "denied") : "none"));
    return () => { done = true; clearTimeout(t); stream?.getTracks().forEach((x) => x.stop()); };
  }, [host, decode, addrFromQr]);

  const flip = () => { const on = !torch; track.current?.applyConstraints({ advanced: [{ torch: on }] }).then(() => setTorch(on)).catch(() => setTorch(null)); };
  const down = (e) => { if (e.pointerType !== "mouse" && !e.target.closest("button,label")) drag.current = { y: e.clientY, dy: 0 }; };
  const move = (e) => { const d = drag.current; if (!d) return; d.dy = Math.max(0, e.clientY - d.y); if (d.dy > 6) { root.current.style.transition = "none"; root.current.style.translate = `0 ${d.dy}px`; } };
  const up = () => { const d = drag.current; drag.current = null; if (!d) return; root.current.style.transition = ""; root.current.style.translate = ""; if (d.dy > 120) onClose(); };

  const Pick = ({ main }) => (
    <label className={`qs-btn${main ? " main" : ""}`}>
      Choose screenshot instead
      <input type="file" accept="image/*" hidden onChange={(e) => { onClose(); onPick(e); }} />
    </label>);

  if (!host) return null;
  return createPortal(
    <div ref={root} className={`qs${hit ? " hit" : ""}${err ? " err" : ""}`} role="dialog" aria-modal="true" aria-label="Scan your wallet QR"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {!err && <video ref={v} className="qs-vid" playsInline muted />}
      {!err && <div className="qs-win" aria-hidden="true"><i /><i /><i /><i /><span className="qs-line" /><b className="qs-ok">✓</b></div>}
      <div className="qs-top">
        <button type="button" className="qs-ic" aria-label="Close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <b>Scan your wallet QR</b>
        {torch !== null ? (
          <button type="button" className={`qs-ic${torch ? " on" : ""}`} aria-label="Flashlight" aria-pressed={torch} onClick={flip}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 2h10l-2 6H9zM9 8h6v13a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM12 13v3" /></svg>
          </button>) : <span className="qs-ic ghost" aria-hidden="true" />}
      </div>
      {err ? (
        <div className="qs-panel">
          <span className="qs-big" aria-hidden="true">📷</span>
          {err === "denied" ? (<>
            <b>Allow the camera to scan</b>
            <p>iPhone: aA in the address bar → Website Settings → Camera → Allow.</p>
            <p>Android: lock icon in the address bar → Permissions → Camera → Allow.</p>
            <p>Then try again.</p>
          </>) : (<>
            <b>The camera is not available here</b>
            <p>No problem: take a screenshot of your Receive QR and choose it.</p>
          </>)}
          <p className="qs-hint">Binance app → Agentic Wallet → Receive</p>
        </div>
      ) : <p className="qs-hint qs-under">{hit ? "Found your wallet ✓" : "Binance app → Agentic Wallet → Receive, then point at the QR"}</p>}
      <div className="qs-foot">
        <Pick main={!!err} />
        <button type="button" className="qs-btn" onClick={onClose}>Cancel</button>
      </div>
    </div>, host);
}
