"use client";
import { useEffect, useRef, useState } from "react";
import "./iosA2hs.css";

// iPhone "Add to Home Screen" guide: white card, a real-looking iPhone with the ZeroBots icon lit up, then two boxed steps
// with drawings of Safari's bar and share list. Designed at 382 px wide; scaled down as a whole so it fits small iPhones.
const G = "#5A8F00", LIME = "#C6FF3D", INK = "#14171C";

function Hand({ x, y, s = 1 }) { // 3D-style pointing hand, fingertip at (x, y)
  return (
    <g className="a2-hand" transform={`translate(${x} ${y}) rotate(-28) scale(${s})`}>
      <defs>
        <linearGradient id="a2-skin" x1="0" x2="1"><stop offset="0" stopColor="#FFE1CC" /><stop offset=".55" stopColor="#F5BE9C" /><stop offset="1" stopColor="#D98F6A" /></linearGradient>
      </defs>
      <ellipse cx="6" cy="62" rx="20" ry="4" fill="#00000018" />
      <rect x="-6" y="0" width="12" height="32" rx="6" fill="url(#a2-skin)" stroke="#C47C58" strokeWidth=".8" />
      <ellipse cx="0" cy="5" rx="3.6" ry="3" fill="#FFF1E6" opacity=".9" />
      <path d="M-10 26c0-4 3-6 6-6h16c6 0 10 4 10 10v10c0 7-5 12-12 12H-2c-5 0-8-4-8-9z" fill="url(#a2-skin)" stroke="#C47C58" strokeWidth=".8" />
      <path d="M6 24v8M12 24v9M18 26v7" stroke="#C47C58" strokeWidth=".9" strokeLinecap="round" />
      <path d="M-10 30c-6 0-9 4-8 8 1 3 5 4 8 2" fill="url(#a2-skin)" stroke="#C47C58" strokeWidth=".8" />
      <rect x="-11" y="48" width="36" height="16" rx="4" fill={LIME} stroke="#7FA51A" strokeWidth=".8" />
      <rect x="-11" y="48" width="36" height="4" rx="2" fill="#0A0C0F" />
    </g>
  );
}
const Target = ({ cx, cy, children }) => (<>
  <circle className="a2-pulse" cx={cx} cy={cy} r="38" fill={LIME} opacity=".28" />
  <circle cx={cx} cy={cy} r="31" fill="#fff" stroke={LIME} strokeWidth="3" />
  {children}
</>);

function Phone() {
  const col = [22, 50, 78, 106], row = [40, 72];
  const at = (i) => [col[i % 4], row[Math.floor(i / 4)]];
  const I = 22;
  const icon = (i, bg, glyph, extra) => { const [x, y] = at(i); return <g key={i} transform={`translate(${x} ${y})`}><rect width={I} height={I} rx="5.5" fill={bg} {...extra} />{glyph}</g>; };
  return (
    <svg viewBox="0 0 334 124" className="a2-art a2-ph" aria-hidden="true">
      <defs>
        <linearGradient id="a2-metal" x1="0" x2="1"><stop offset="0" stopColor="#A9BF5A" /><stop offset=".45" stopColor="#EEF6CF" /><stop offset="1" stopColor="#97AD4C" /></linearGradient>
        <linearGradient id="a2-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#EAF8C9" /><stop offset=".6" stopColor="#CDEBDD" /><stop offset="1" stopColor="#B9DDF0" /></linearGradient>
        <linearGradient id="a2-beam" x1="0" x2="1"><stop offset="0" stopColor={LIME} stopOpacity=".75" /><stop offset="1" stopColor={LIME} stopOpacity=".12" /></linearGradient>
        <radialGradient id="a2-glow"><stop offset="0" stopColor={LIME} stopOpacity=".55" /><stop offset="1" stopColor={LIME} stopOpacity="0" /></radialGradient>
        <linearGradient id="a2-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
        <linearGradient id="a2-cam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E5E7EB" /><stop offset="1" stopColor="#9CA3AF" /></linearGradient>
        <clipPath id="a2-scr"><rect x="15" y="11" width="118" height="150" rx="21" /></clipPath>
        <clipPath id="a2-zi"><rect x="106" y="72" width="22" height="22" rx="5.5" /></clipPath>
        <clipPath id="a2-big"><rect x="244" y="22" width="77" height="77" rx="18" /></clipPath>
      </defs>
      <rect x="7.5" y="36" width="3" height="12" rx="1.5" fill="#97AD4C" /><rect x="7.5" y="54" width="3" height="18" rx="1.5" fill="#97AD4C" /><rect x="137.5" y="44" width="3" height="24" rx="1.5" fill="#97AD4C" />
      <rect x="10" y="6" width="128" height="160" rx="26" fill="url(#a2-metal)" />
      <rect x="13" y="9" width="122" height="154" rx="23" fill="#0A0C0F" />
      <g clipPath="url(#a2-scr)">
        <rect x="15" y="11" width="118" height="150" fill="url(#a2-wall)" />
        <text x="27" y="25" fill="#111" fontSize="8" fontWeight="700" fontFamily="Inter,sans-serif">9:41</text>
        <rect x="58" y="15" width="32" height="10" rx="5" fill="#000" />
        <g fill="#111"><rect x="99" y="21" width="1.8" height="3" rx=".5" /><rect x="101.8" y="19.8" width="1.8" height="4.2" rx=".5" /><rect x="104.6" y="18.6" width="1.8" height="5.4" rx=".5" /></g>
        <path d="M108.5 20.5a5 5 0 0 1 7 0M110 22.2a2.8 2.8 0 0 1 4 0" fill="none" stroke="#111" strokeWidth="1.1" strokeLinecap="round" /><circle cx="112" cy="23.6" r=".8" fill="#111" />
        <rect x="117.5" y="18.8" width="10" height="5.4" rx="1.6" fill="none" stroke="#111" strokeWidth=".8" /><rect x="118.7" y="20" width="7" height="3" rx=".8" fill="#111" />
        {icon(0, "#34C759", <><rect x="4" y="7" width="9.5" height="8" rx="2" fill="#fff" /><path d="M14.5 9.5l4-2.5v8l-4-2.5z" fill="#fff" /></>)}
        {icon(1, "#fff", <><text x="11" y="7" fill="#FF3B30" fontSize="4.6" fontWeight="700" textAnchor="middle" fontFamily="Inter,sans-serif">MON</text><text x="11" y="18" fill="#111" fontSize="11" fontWeight="500" textAnchor="middle" fontFamily="Inter,sans-serif">6</text></>)}
        {icon(2, "#fff", <g transform="translate(11 11)">{["#FF9500", "#FFCC00", "#34C759", "#5AC8FA", "#AF52DE", "#FF2D55"].map((c, k) => <ellipse key={k} cx="0" cy="-4.4" rx="2.6" ry="4.4" fill={c} opacity=".85" transform={`rotate(${k * 60})`} />)}</g>)}
        {icon(3, "url(#a2-cam)", <><rect x="4" y="7" width="14" height="10" rx="2.5" fill="#3A3A3C" /><circle cx="11" cy="12" r="3.2" fill="#8E8E93" stroke="#1C1C1E" strokeWidth="1" /><rect x="7" y="5.5" width="4" height="2" rx="1" fill="#3A3A3C" /></>)}
        {icon(4, "#E8F5DD", <><path d="M0 15L22 7" stroke="#F7C948" strokeWidth="3" /><path d="M8 0v22" stroke="#fff" strokeWidth="2.4" /><circle cx="14" cy="9" r="3.4" fill="#0A84FF" stroke="#fff" strokeWidth="1.2" /></>, { clipPath: undefined })}
        {icon(5, "#fff", <path d="M11 17.5s-6.5-4-6.5-8.2A3.4 3.4 0 0 1 11 7.6a3.4 3.4 0 0 1 6.5 1.7c0 4.2-6.5 8.2-6.5 8.2z" fill="#FF2D55" />)}
        {icon(6, "#000", <><rect x="4" y="5" width="14" height="5" rx="1.5" fill="#FF9500" /><rect x="4" y="8" width="14" height="5" rx="1.5" fill="#34C759" /><rect x="4" y="11" width="14" height="6" rx="1.5" fill="#0A84FF" /></>)}
        <polygon points="128,73 246,26 246,95 128,93" fill="url(#a2-beam)" />
        <rect x="106" y="72" width="22" height="22" rx="5.5" fill="#0A0C0F" />
        <image href="/icons/icon-192.png" x="106" y="72" width="22" height="22" clipPath="url(#a2-zi)" />
        <rect x="104.8" y="70.8" width="24.4" height="24.4" rx="6.5" fill="none" stroke={LIME} strokeWidth="1.6" />
      </g>
      <polygon points="133,74 246,26 246,95 133,92" fill="url(#a2-beam)" opacity=".7" />
      <rect x="0" y="84" width="150" height="42" fill="url(#a2-fade)" />
      <circle className="a2-pulse" cx="282.5" cy="60.5" r="56" fill="url(#a2-glow)" />
      <rect x="244" y="22" width="77" height="77" rx="18" fill="#0A0C0F" />
      <image href="/icons/icon-512.png" x="244" y="22" width="77" height="77" clipPath="url(#a2-big)" />
      <rect x="244" y="22" width="77" height="77" rx="18" fill="none" stroke={LIME} strokeWidth="1.5" strokeOpacity=".8" />
    </svg>
  );
}

function SafariArt() {
  return (
    <svg viewBox="0 0 294 92" className="a2-art a2-pic" aria-hidden="true">
      <rect width="294" height="92" rx="14" fill="#F2F3F5" />
      <rect x="12" y="10" width="270" height="30" rx="10" fill="#fff" />
      <text x="25" y="30" fill={INK} fontSize="12" fontWeight="700" fontFamily="Inter,sans-serif">AA</text>
      <g fill="none" stroke="#8E8E93" strokeWidth="1.2"><rect x="99" y="20" width="7" height="6" rx="1.2" /><path d="M100.5 20v-2a2 2 0 0 1 4 0v2" /></g>
      <text x="111" y="30" fill={INK} fontSize="12" fontFamily="Inter,sans-serif">zerobots.network</text>
      <path d="M266 19.5a6 6 0 1 1-4.3 1.8M261.2 16.5v4.6h4.6" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      <g fill="none" stroke={G} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M34 58l-6 6 6 6" /><path d="M76 58l6 6-6 6" opacity=".4" />
        <path d="M208 57h9a3 3 0 0 1 3 3v12l-7.5-4-7.5 4V60a3 3 0 0 1 3-3z" />
        <rect x="252" y="58" width="13" height="13" rx="3" /><path d="M256 55h11a2 2 0 0 1 2 2v11" />
      </g>
      <Target cx={147} cy={64}>
        <g transform="translate(135 49)" fill="none" stroke={G} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v16M6 8l6-6 6 6" /><path d="M7 13H4.5a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 4.5 28h15a1.5 1.5 0 0 0 1.5-1.5v-12a1.5 1.5 0 0 0-1.5-1.5H17" /></g>
      </Target>
      <Hand x={160} y={78} s={0.8} />
    </svg>
  );
}

function ShareArt() {
  return (
    <svg viewBox="0 0 294 92" className="a2-art a2-pic" aria-hidden="true">
      <rect width="294" height="92" rx="14" fill="#F2F3F5" />
      <rect x="12" y="10" width="270" height="72" rx="12" fill="#fff" />
      <text x="26" y="34" fill={INK} fontSize="12.5" fontFamily="Inter,sans-serif">Find on Page</text>
      <g fill="none" stroke="#8E8E93" strokeWidth="1.5" strokeLinecap="round"><circle cx="262" cy="28" r="5.5" /><path d="M266 32l4 4" /></g>
      <path d="M26 46h244" stroke="#E5E7EB" />
      <text x="26" y="68" fill={INK} fontSize="12.5" fontWeight="700" fontFamily="Inter,sans-serif">Add to Home Screen</text>
      <Target cx={248} cy={63}>
        <g fill="none" stroke={G} strokeWidth="2.4" strokeLinecap="round"><rect x="237" y="52" width="22" height="22" rx="5.5" /><path d="M248 57.5v11M242.5 63h11" /></g>
      </Target>
      <Hand x={260} y={77} s={0.8} />
    </svg>
  );
}

const ios = () => (typeof navigator === "undefined" ? "safari" : /CriOS/.test(navigator.userAgent) ? "chrome" : /FxiOS/.test(navigator.userAgent) ? "firefox" : "safari");

export default function IosA2hs({ onClose }) {
  const card = useRef(null), x = useRef(null);
  const [fit, setFit] = useState({ k: 1, h: 0 });
  useEffect(() => {
    const fit = () => { const c = card.current; if (!c) return; setFit({ k: Math.min(1, (innerWidth - 24) / c.offsetWidth, (innerHeight - 24) / c.offsetHeight), h: c.offsetHeight }); };
    fit(); addEventListener("resize", fit);
    const t = setTimeout(() => card.current?.focus({ preventScroll: true }), 50);
    return () => { removeEventListener("resize", fit); clearTimeout(t); };
  }, []);
  const br = ios();
  return (
    <div className="a2-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="a2" tabIndex={-1} ref={card} style={fit.k < 1 ? { transform: `scale(${fit.k})`, transformOrigin: "top center", marginBottom: -(1 - fit.k) * fit.h } : undefined} role="dialog" aria-modal="true" aria-labelledby="a2-t">
        <div className="a2-hd">
          <b id="a2-t">Add to Home Screen</b>
          <button type="button" ref={x} className="a2-x" aria-label="Close" onClick={onClose}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        </div>
        <p className="a2-sub">To install the app, add this website to your home screen.</p>
        <Phone />
        <div className="a2-s">
          <p><span className="a2-n">01</span>{br === "safari" ? <>In your Safari browser menu, tap the <b>Share icon</b> <span className="a2-dim">(Brave: tap ••• first)</span></> : <>In {br === "chrome" ? "Chrome" : "your browser"}, tap the <b>Share icon</b> in the address bar</>}</p>
          <SafariArt />
        </div>
        <div className="a2-s">
          <p><span className="a2-n">02</span>Choose <b>Add to Home Screen</b> in the options.</p>
          <ShareArt />
        </div>
      </div>
    </div>
  );
}
