"use client";
import { useEffect, useState } from "react";
import { copy } from "../lib/copy";
import { useOverlay } from "../lib/overlay";
import "./installApp.css";
import IosA2hs from "./IosA2hs";

// "Install app" for the ZeroBots PWA.
// prompt  : Chrome / Edge / Android with beforeinstallprompt -> the browser's own install dialog
// ios     : iPhone / iPad -> illustrated guide: Share -> Add to Home Screen
// android : Android browser without the prompt -> guide: ⋮ -> Add to Home screen / Install app
// inapp   : in-app browsers (Binance, X, Telegram, ...) cannot install -> "Open in Safari / Chrome" + Copy link
// Nothing shows inside the installed app (display-mode: standalone).
let deferred = null;
const subs = new Set();
const ping = () => subs.forEach((f) => f());
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; ping(); });
  addEventListener("appinstalled", () => { deferred = null; localStorage.setItem("zb.installed", "1"); ping(); });
}

const INAPP = /FBAN|FBAV|Instagram|Line\/|Twitter|Telegram|Binance|BNC\/|MicroMessenger|TikTok|musical_ly|; wv\)|WebView/i;

export function platform() {
  if (typeof navigator === "undefined") return { standalone: true };
  const ua = navigator.userAgent;
  return {
    standalone: matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
    ios: /iphone|ipad|ipod/i.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1),
    android: /android/i.test(ua),
    inapp: INAPP.test(ua),
    mobile: matchMedia("(max-width: 899px)").matches || /iphone|ipad|ipod|android/i.test(ua),
  };
}

export function useInstall() {
  const [, bump] = useState(0);
  const [p, setP] = useState({ standalone: true });
  useEffect(() => { const f = () => bump((x) => x + 1); subs.add(f); setP(platform()); return () => subs.delete(f); }, []);
  const kind = p.standalone ? null : p.inapp ? "inapp" : deferred ? "prompt" : p.ios ? "ios" : p.android ? "android" : null;
  return { ...p, kind, available: !!kind };
}

// Call after the first completed on-chain action: the install guide may then show once.
export const markAction = () => { try { localStorage.setItem("zb.didAction", "1"); } catch {} };

/* ---------- illustrations (inline SVG, our palette) ---------- */
const L = "#C6FF3D", INK = "#F2F4F7", BAR = "#1B2029", DIM = "#8B94A1";

function Hand({ x, y }) { // a pointing hand, fingertip at (x, y)
  return (
    <g className="ia-hand" transform={`translate(${x} ${y}) rotate(-18)`} stroke="#0B0E11" strokeWidth="1.6" fill={INK}>
      <rect x="-5" y="0" width="10" height="24" rx="5" />
      <rect x="-13" y="16" width="30" height="24" rx="10" />
      <path d="M-6 24v-2M1 24v-2M8 24v-2" stroke="#0B0E11" strokeLinecap="round" />
    </g>
  );
}
const Ring = ({ cx, cy, r = 18 }) => <><circle className="ia-pulse" cx={cx} cy={cy} r={r + 6} fill={L} opacity=".14" /><circle cx={cx} cy={cy} r={r} fill="none" stroke={L} strokeWidth="2.6" /></>;
const ShareGlyph = ({ x, y, c = "#7dd3fc" }) => (
  <g transform={`translate(${x - 9} ${y - 11})`} fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 1v13M4.5 5.5 9 1l4.5 4.5" /><path d="M5 9H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1h-2" />
  </g>
);

function HeroArt() {
  const cells = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) cells.push([14 + c * 18, 26 + r * 20]);
  return (
    <svg viewBox="0 0 300 150" className="ia-art" aria-hidden="true">
      <defs>
        <linearGradient id="ia-beam" x1="0" x2="1"><stop offset="0" stopColor={L} stopOpacity=".55" /><stop offset="1" stopColor={L} stopOpacity="0" /></linearGradient>
        <radialGradient id="ia-glow"><stop offset="0" stopColor={L} stopOpacity=".45" /><stop offset="1" stopColor={L} stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="40" y="6" width="96" height="140" rx="16" fill="#0B0E11" stroke="#3a414c" strokeWidth="2" />
      <rect x="72" y="12" width="32" height="7" rx="3.5" fill="#000" />
      <g transform="translate(40 0)">
        {cells.map(([x, y], i) => i === 9
          ? <rect key={i} x={x - 1} y={y - 1} width="16" height="16" rx="4.5" fill="none" stroke={L} strokeWidth="2" />
          : <rect key={i} x={x} y={y} width="14" height="14" rx="4" fill={["#2a313c", "#232a34", "#2f3742"][i % 3]} />)}
      </g>
      <polygon points="96,62 214,32 214,126" fill="url(#ia-beam)" />
      <circle cx="226" cy="79" r="62" fill="url(#ia-glow)" />
      <image href="/icons/icon-192.png" x="186" y="39" width="80" height="80" clipPath="inset(0 round 20px)" />
      <rect x="186" y="39" width="80" height="80" rx="20" fill="none" stroke={L} strokeWidth="2" />
    </svg>
  );
}

function SafariBar() {
  return (
    <svg viewBox="0 0 300 140" className="ia-art" aria-hidden="true">
      <rect x="8" y="6" width="284" height="38" rx="13" fill={BAR} />
      <text x="24" y="30" fill={INK} fontSize="13" fontWeight="600" fontFamily="Space Grotesk,sans-serif">AA</text>
      <text x="150" y="30" fill={INK} fontSize="13" textAnchor="middle" fontFamily="Space Grotesk,sans-serif">🔒 zerobots.network</text>
      <path d="M268 19a7 7 0 1 1-5 2M263 16v5h5" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      <g fill="none" stroke={DIM} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M34 76l-7 7 7 7" /><path d="M86 76l7 7-7 7" />
        <path d="M206 76h10a3 3 0 0 1 3 3v12l-8-4-8 4V79a3 3 0 0 1 3-3z" />
        <rect x="252" y="74" width="16" height="16" rx="3" /><path d="M256 71h14a2 2 0 0 1 2 2v14" />
      </g>
      <Ring cx={150} cy={83} r={19} />
      <ShareGlyph x={150} y={83} />
      <Hand x={164} y={96} />
    </svg>
  );
}

function ShareSheet() {
  return (
    <svg viewBox="0 0 300 138" className="ia-art" aria-hidden="true">
      <rect x="8" y="6" width="284" height="44" rx="12" fill={BAR} />
      <text x="24" y="33" fill={INK} fontSize="13.5" fontFamily="Space Grotesk,sans-serif">Find on Page</text>
      <g fill="none" stroke={DIM} strokeWidth="1.8"><circle cx="266" cy="26" r="7" /><path d="M271 31l5 5" strokeLinecap="round" /></g>
      <rect x="8" y="58" width="284" height="44" rx="12" fill={BAR} stroke={L} strokeOpacity=".5" />
      <text x="24" y="85" fill={INK} fontSize="13.5" fontWeight="600" fontFamily="Space Grotesk,sans-serif">Add to Home Screen</text>
      <Ring cx={266} cy={80} r={16} />
      <g fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round"><rect x="258" y="72" width="16" height="16" rx="4" /><path d="M266 76v8M262 80h8" /></g>
      <Hand x={276} y={92} />
    </svg>
  );
}

function ChromeBar() {
  return (
    <svg viewBox="0 0 300 94" className="ia-art" aria-hidden="true">
      <rect x="8" y="12" width="284" height="44" rx="22" fill={BAR} />
      <g fill="none" stroke={DIM} strokeWidth="1.8"><path d="M26 28v-3a4 4 0 0 1 8 0v3" /><rect x="23" y="28" width="14" height="11" rx="2.5" /></g>
      <text x="48" y="39" fill={INK} fontSize="13.5" fontFamily="Space Grotesk,sans-serif">zerobots.network</text>
      <Ring cx={258} cy={34} r={16} />
      <g fill={INK}><circle cx="258" cy="26" r="2.2" /><circle cx="258" cy="34" r="2.2" /><circle cx="258" cy="42" r="2.2" /></g>
      <Hand x={268} y={46} />
    </svg>
  );
}

function ChromeMenu() {
  return (
    <svg viewBox="0 0 300 138" className="ia-art" aria-hidden="true">
      <rect x="8" y="6" width="284" height="44" rx="12" fill={BAR} />
      <text x="54" y="33" fill={INK} fontSize="13.5" fontFamily="Space Grotesk,sans-serif">New tab</text>
      <g fill="none" stroke={DIM} strokeWidth="1.8" strokeLinecap="round"><rect x="22" y="18" width="16" height="16" rx="4" /><path d="M30 22v8M26 26h8" /></g>
      <rect x="8" y="58" width="284" height="44" rx="12" fill={BAR} stroke={L} strokeOpacity=".5" />
      <text x="54" y="85" fill={INK} fontSize="13.5" fontWeight="600" fontFamily="Space Grotesk,sans-serif">Install app / Add to Home screen</text>
      <Ring cx={30} cy={80} r={15} />
      <g fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="23" y="71" width="14" height="18" rx="3" /><path d="M30 76v7M27 80l3 3 3-3" /></g>
      <Hand x={40} y={92} />
    </svg>
  );
}

function Step({ n, children, art }) {
  return (
    <div className="ia-step">
      <div className="ia-sh"><span className="ia-n">{n}</span><p>{children}</p></div>
      {art}
    </div>
  );
}

// Which iPhone browser: Chrome (CriOS) and Firefox (FxiOS) keep Share in the address bar; Safari in the bottom bar.
const iosBrowser = () => (typeof navigator === "undefined" ? "safari" : /CriOS/.test(navigator.userAgent) ? "chrome" : /FxiOS/.test(navigator.userAgent) ? "firefox" : "safari");

export function InstallGuide({ kind, onClose, compact = false }) {
  const [copied, setCopied] = useState(false);
  const br = iosBrowser();
  useOverlay(true, onClose); // Esc, Back button, scroll lock
  if (kind === "ios") return <IosA2hs onClose={onClose} />;
  const link = "https://zerobots.network/app";
  return (
    <div className={`ia-bg${compact ? " ia-c" : ""}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ia-card" role="dialog" aria-modal="true" aria-labelledby="ia-t">
        <button type="button" className="ia-x" aria-label="Close" onClick={onClose}>✕</button>
        {kind === "inapp" ? (<>
          <b id="ia-t" className="ia-title">Open in your browser to install</b>
          <p className="ia-sub">This in-app browser can't add apps to your Home Screen. Open ZeroBots in Safari (iPhone) or Chrome (Android), then install it there.</p>
          <HeroArt />
          <Step n="01" art={null}>Tap <b>⋯</b> or <b>⋮</b> in this app, then <b>Open in browser</b>. Or copy the link and paste it in Safari / Chrome.</Step>
          <button type="button" className="ia-copy" onClick={() => { copy(link).then((y) => y && setCopied(true)); }}>{copied ? "Link copied ✓" : "Copy link"}</button>
          <p className="ia-note ia-link">{link}</p>
        </>) : (<>
          <b id="ia-t" className="ia-title">{compact ? "Add ZeroBots to your Home Screen" : "Add to Home Screen"}</b>
          <p className="ia-sub">{compact ? "One tap to your daily check-in, like a real app." : "To install the app, add this website to your home screen."}</p>
          <HeroArt />
          {kind === "android" ? (<>
            <Step n="01" art={<ChromeBar />}>In Chrome, tap the <b>⋮ menu</b> at the top right</Step>
            <Step n="02" art={<ChromeMenu />}>Choose <b>Install app</b> or <b>Add to Home screen</b></Step>
          </>) : (<>
            {!compact && <p className="ia-note">Do it on this page (<b>zerobots.network/app</b>) so the icon opens straight into the app.</p>}
            <Step n="01" art={<SafariBar />}>{br === "safari" ? <>Tap the <b>Share icon</b> in the bottom bar <span className="ia-dim">(Brave: tap ••• then Share)</span></> : <>Tap the <b>Share icon</b> in the address bar</>}</Step>
            <Step n="02" art={<ShareSheet />}>Choose <b>Add to Home Screen</b>, then tap <b>Add</b></Step>
            {!compact && <p className="ia-note">On iPhone the Home Screen app keeps its own storage, so it asks for your wallet address once more the first time. After that it remembers it.</p>}
          </>)}
        </>)}
      </div>
    </div>
  );
}

async function runPrompt() { const e = deferred; deferred = null; e.prompt(); await e.userChoice.catch(() => {}); ping(); }

const AddIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></svg>
);

// Permanent "Install app" item (sidebar, Pass tab). Renders nothing where installing is not possible or already done.
export function InstallButton({ className = "btn sm ghost", label = "Install app" }) {
  const { kind } = useInstall();
  const [open, setOpen] = useState(false);
  if (!kind) return null;
  return (<>
    <button type="button" className={className} onClick={() => (kind === "prompt" ? runPrompt() : setOpen(true))}><AddIcon /> {label}</button>
    {open && <InstallGuide kind={kind} onClose={() => setOpen(false)} />}
  </>);
}

// Phones: a small "Get the app" banner from the first visit (Android has no install button of its own we can show);
// the guide opens by itself once, from the 2nd visit or after the first completed action. ✕ hides the banner for 14 days.
export function InstallBanner() {
  const { kind, mobile } = useInstall();
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("zb.visitCounted")) { sessionStorage.setItem("zb.visitCounted", "1"); localStorage.setItem("zb.visits", String(+(localStorage.getItem("zb.visits") || 0) + 1)); }
      const hid = +(localStorage.getItem("zb.installHide") || 0); // ms timestamp ("1" from older versions counts as long ago)
      setShow(!(hid > 1 && Date.now() - hid < 14 * 864e5));
    } catch {}
  }, []);
  useEffect(() => {
    const ready = +(localStorage.getItem("zb.visits") || 0) >= 2 || localStorage.getItem("zb.didAction");
    if (!show || !ready || !kind || !mobile || kind === "prompt" || localStorage.getItem("zb.installAuto")) return;
    localStorage.setItem("zb.installAuto", "1");
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, [show, kind, mobile]);
  if (!kind || !mobile || !show) return open ? <InstallGuide kind={kind} onClose={() => setOpen(false)} /> : null;
  return (<>
    <div className="ibanner in">
      <img src="/icons/icon-192.png" alt="" width="40" height="40" />
      <div><b>Get the ZeroBots app</b><span>One tap from your Home Screen. Your wallet stays remembered.</span></div>
      <button type="button" className="btn sm" onClick={() => (kind === "prompt" ? runPrompt() : setOpen(true))}>Install</button>
      <button type="button" className="ix" aria-label="Hide" onClick={() => { localStorage.setItem("zb.installHide", String(Date.now())); setShow(false); }}>✕</button>
    </div>
    {open && <InstallGuide kind={kind} onClose={() => setOpen(false)} />}
  </>);
}

// iPhone / iPad in a browser: the Add to Home Screen guide opens by itself on the first page of a visit (once per
// browser session; ✕ hides it for 3 days). Never in the installed app, on Android or desktop, in in-app browsers,
// for crawlers, or over a popup that is already open.
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless/i;
export function IosInstallPrompt() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const p = platform();
    if (!p.ios || p.standalone || p.inapp || BOT.test(navigator.userAgent) || location.pathname.startsWith("/brand")) return;
    try {
      if (sessionStorage.getItem("zb.a2hsShown") || Date.now() - +(localStorage.getItem("zb.a2hsHide") || 0) < 3 * 864e5) return;
    } catch { return; }
    const t = setTimeout(() => {
      if (document.body.style.position === "fixed") return; // a popup is already open (useOverlay locks the page)
      sessionStorage.setItem("zb.a2hsShown", "1"); localStorage.setItem("zb.installAuto", "1"); // /app's own banner stays quiet
      setOpen(true);
    }, 900);
    return () => clearTimeout(t);
  }, []);
  if (!open) return null;
  return <InstallGuide kind="ios" compact onClose={() => { try { localStorage.setItem("zb.a2hsHide", String(Date.now())); } catch {} setOpen(false); }} />;
}
