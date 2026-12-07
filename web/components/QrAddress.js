"use client";
import { useEffect, useRef, useState } from "react";

// "Read address from QR screenshot": reads the PUBLIC address in the player's own Receive QR (plain 0x… or EIP-681 ethereum:0x…@56).
// Not a QR login or wallet pairing: nothing is signed or connected; the app only learns which address to show (view-only).
export const addrFromQr = (t) => String(t || "").match(/0x[0-9a-fA-F]{40}(?![0-9a-fA-F])/)?.[0] || null;

// BarcodeDetector where the browser has it (Android, macOS), jsQR elsewhere (iPhone, Windows).
async function decode(source, w, h) {
  if ("BarcodeDetector" in window) {
    try { const r = await new window.BarcodeDetector({ formats: ["qr_code"] }).detect(source); if (r[0]?.rawValue) return r[0].rawValue; } catch {}
  }
  const c = document.createElement("canvas");
  const k = Math.min(1, 1600 / Math.max(w, h)); // big phone screenshots: scale down, QR stays readable
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(source, 0, 0, c.width, c.height);
  const { default: jsQR } = await import("jsqr");
  return jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "attemptBoth" })?.data || null;
}

export async function addressFromImage(file) {
  const bmp = await createImageBitmap(file);
  try { return addrFromQr(await decode(bmp, bmp.width, bmp.height)); } finally { bmp.close?.(); }
}

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

function Camera({ onFound, onClose }) {
  const v = useRef(null);
  const cb = useRef(onFound); cb.current = onFound;
  const [err, setErr] = useState("");
  useEffect(() => {
    let stream, t, done = false;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => {
      stream = s; v.current.srcObject = s; v.current.play().catch(() => {});
      const tick = async () => {
        if (done) return;
        const el = v.current;
        if (el?.videoWidth) { const a = addrFromQr(await decode(el, el.videoWidth, el.videoHeight).catch(() => null)); if (a) { done = true; return cb.current(a); } }
        t = setTimeout(tick, 300);
      };
      tick();
    }).catch(() => setErr("Camera not available. Choose a screenshot instead."));
    return () => { done = true; clearTimeout(t); stream?.getTracks().forEach((x) => x.stop()); };
  }, []);
  return (
    <div className="qr-cam" role="dialog" aria-label="Scan your Receive QR">
      {err ? <p>{err}</p> : <video ref={v} playsInline muted />}
      <span className="qr-frame" aria-hidden="true" />
      <button type="button" className="btn ghost sm" onClick={onClose}>Cancel</button>
    </div>
  );
}

const QrPhone = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
    <rect x="5" y="1.5" width="16" height="23" rx="3.5" stroke="#C6FF3D" strokeWidth="1.6" />
    <g fill="#F2F4F7"><rect x="8.5" y="6" width="4" height="4" rx=".8" /><rect x="13.5" y="6" width="4" height="4" rx=".8" /><rect x="8.5" y="11" width="4" height="4" rx=".8" /><rect x="14.5" y="12" width="2" height="2" /><rect x="13.5" y="14" width="2" height="2" /><rect x="15.5" y="14" width="2" height="2" /></g>
    <rect x="10" y="19.5" width="6" height="1.6" rx=".8" fill="#C6FF3D" />
  </svg>
);

export function QrSignInCard({ onAddress, say, primary = false }) {
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cam, setCam] = useState(false);
  const [canCam, setCanCam] = useState(false);
  useEffect(() => { setCanCam(!!navigator.mediaDevices?.getUserMedia && matchMedia("(pointer: coarse)").matches); }, []);
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      const a = await addressFromImage(f);
      if (a) setFound(a); else say("No wallet QR found in that picture. Screenshot the Receive screen with the QR fully visible.", true);
    } catch { say("Could not read that picture. Try another screenshot.", true); } finally { setBusy(false); }
  };
  return (
    <div className={`card in aisign qrcard${primary ? " hero" : ""}`} style={{ display: "block", animationDelay: ".05s" }}>
      <div className="ais-hd"><span className="ais-ic" aria-hidden="true"><QrPhone /></span><div><b style={{ fontSize: primary ? 18 : 16 }}>Read address from QR screenshot</b>{primary && <span className="rec">Easiest on phones</span>}</div></div>
      <ol className="ais-steps">
        <li><i>1</i><span>Binance app → <b>Agentic Wallet</b> → <b>Receive</b> → take a screenshot</span></li>
        <li><i>2</i><span>Tap <b>Choose screenshot</b> and pick it: you are in</span></li>
      </ol>
      <p className="dim xs" style={{ margin: "0 0 2px" }}>We only read the public address in the QR. Nothing is signed or connected.</p>
      {found ? (
        <div className="qr-ok">
          <span>Is this your Agentic Wallet?</span>
          <b className="mono">{short(found)}</b>
          <div className="qr-row">
            <button type="button" className="btn sm" onClick={() => onAddress(found)}>Yes, sign in</button>
            <button type="button" className="btn ghost sm" onClick={() => setFound(null)}>No</button>
          </div>
        </div>
      ) : (
        <div className="qr-row">
          <label className={`btn sm${primary ? "" : " ghost"}${busy ? " dis" : ""}`}>
            {busy ? "Reading…" : "Choose screenshot"}
            <input type="file" accept="image/*" onChange={pick} hidden disabled={busy} />
          </label>
          {canCam && <button type="button" className="btn ghost sm" onClick={() => setCam(true)}>Scan with camera</button>}
        </div>
      )}
      {cam && <Camera onFound={(a) => { setCam(false); setFound(a); }} onClose={() => setCam(false)} />}
    </div>
  );
}
