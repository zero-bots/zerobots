"use client";
import { useEffect, useState } from "react";
import QrScanner from "./QrScanner";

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

const ScanIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M9 9h6v6H9z" /></svg>;

const QrPhone = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
    <rect x="5" y="1.5" width="16" height="23" rx="3.5" stroke="currentColor" strokeWidth="1.8" />
    <g fill="currentColor"><rect x="8.5" y="6" width="4" height="4" rx=".8" /><rect x="13.5" y="6" width="4" height="4" rx=".8" /><rect x="8.5" y="11" width="4" height="4" rx=".8" /><rect x="14.5" y="12" width="2" height="2" /><rect x="13.5" y="14" width="2" height="2" /><rect x="15.5" y="14" width="2" height="2" /></g>
    <rect x="10" y="19.5" width="6" height="1.6" rx=".8" fill="currentColor" />
  </svg>
);

export function QrSignInCard({ onAddress, say, primary = false, bare = false }) {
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
  const scanner = cam && <QrScanner decode={decode} addrFromQr={addrFromQr} onPick={pick} onFound={(a) => { setCam(false); say("Signed in (view-only)"); onAddress(a); }} onClose={() => setCam(false)} />;
  const confirm = found && (
    <div className="qr-ok">
      <span>Is this your Agentic Wallet?</span>
      <b className="mono">{short(found)}</b>
      <div className="qr-row">
        <button type="button" className="btn sm" onClick={() => onAddress(found)}>Yes, sign in</button>
        <button type="button" className="btn ghost sm" onClick={() => setFound(null)}>No</button>
      </div>
    </div>
  );
  // bare: one "Scan wallet QR" button inside the sign-in card. With a camera it opens the scanner (which also offers
  // "Choose screenshot"); without one it opens the photo picker directly.
  if (bare) return (
    <>
      {confirm || (canCam
        ? <button type="button" className="btn ghost sgw-b" onClick={() => setCam(true)}><ScanIcon /> Scan wallet QR</button>
        : <label className={`btn ghost sgw-b${busy ? " dis" : ""}`}><ScanIcon /> {busy ? "Reading…" : "Scan wallet QR"}<input type="file" accept="image/*" onChange={pick} hidden disabled={busy} /></label>)}
      <p className="sgw-c">{canCam ? "Agentic Wallet → Receive. Scan the QR, or pick a screenshot of it." : "Agentic Wallet → Receive → screenshot the QR, then tap Scan wallet QR."}</p>
      {scanner}
    </>
  );
  return (
    <div className={`card in qrcard${primary ? " hero" : ""}`} style={{ display: "block", animationDelay: ".05s" }}>
      <div className="sq-hd"><span className="sq-ic" aria-hidden="true"><QrPhone /></span>
        <div><b>Scan my wallet QR</b>{primary && <span className="rec">Easiest on phones</span>}<small>Binance app → Agentic Wallet → Receive → screenshot</small></div></div>
      {confirm || (
        <div className="sq-btns">
          <label className={`btn${busy ? " dis" : ""}`}>
            {busy ? "Reading…" : "Upload screenshot"}
            <input type="file" accept="image/*" onChange={pick} hidden disabled={busy} />
          </label>
          {canCam && <button type="button" className="btn ghost" onClick={() => setCam(true)}>Use camera</button>}
        </div>
      )}
      <p className="dim xs sq-note">We only read the public address in the QR. Nothing is signed or connected.</p>
      {scanner}
    </div>
  );
}
