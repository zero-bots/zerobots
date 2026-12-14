"use client";
import { useEffect, useRef, useState } from "react";
import "./iosA2hs.css";

// iPhone "Add to Home Screen" guide: white card, a real-looking iPhone with the ZeroBots icon lit up, then two boxed steps
// with drawings of Safari's bar and share list. Designed at 382 px wide; scaled down as a whole so it fits small iPhones.
const G = "#5A8F00", LIME = "#C6FF3D", INK = "#14171C";

// Pointing hand, one SVG: finger, folded fingers, thumb and wrist flowing straight into the lime cuff (same axis).
// Drawn pointing up with the fingertip at (0, 1); CSS turns it about that point so the tip lands on the target's centre.
const Hand = () => (
  <svg className="a2-hand" viewBox="-20 -2 58 84" width="30" height="43" aria-hidden="true">
    <defs>
      <linearGradient id="a2-skin" x1="0" x2="1"><stop offset="0" stopColor="#F6C7A6" /><stop offset=".4" stopColor="#FFE0CB" /><stop offset="1" stopColor="#D8946D" /></linearGradient>
      <linearGradient id="a2-cuff" x1="0" x2="1"><stop offset="0" stopColor="#A9DD22" /><stop offset=".45" stopColor="#D6FF6B" /><stop offset="1" stopColor="#8DBB17" /></linearGradient>
    </defs>
    <path d="M-6 6c0-4 3-7 6-7s6 3 6 7v24c1-3 4-4 6-4 3 0 5 2 5 5 1-2 3-3 5-3 3 0 5 3 5 6 1-1 3-2 4-2 3 0 5 3 5 6v12c0 8-3 12-7 15H-10c-2-3-3-8-3-14-5-6-8-12-5-15 3-3 7-1 10 3l2 3z" fill="url(#a2-skin)" stroke="#BE7853" strokeWidth="1" strokeLinejoin="round" />
    <path d="M-3.4 3.4c.4-2 1.7-3 3.4-3s3 1 3.4 3c.3 1.9-1.2 3.2-3.4 3.2s-3.7-1.3-3.4-3.2z" fill="#FFF1E7" stroke="#E0AA8A" strokeWidth=".5" />
    <path d="M-3 18.5c2 1 4 1 6 0M-3 21.5c2 1 4 1 6 0M6 30.5v7M17 31.5v6.5M27 34.5v5.5M-7.5 43.5c3 3 7 4 11 3" stroke="#C4825E" strokeWidth=".8" strokeLinecap="round" fill="none" />
    <rect x="-12" y="63" width="42" height="18" rx="4" fill="url(#a2-cuff)" stroke="#7FA51A" strokeWidth=".8" />
    <rect x="-12" y="63" width="42" height="3.5" rx="1.5" fill="#0A0C0F" />
  </svg>
);
// The circled button a step points at, with the hand tapping its centre.
const Target = ({ children }) => <span className="a2-tgt">{children}<Hand /></span>;
const Ico = ({ d, w = 20, sw = 1.9 }) => <svg width={w} height={w} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const SHARE = "M12 3v12M8 7l4-4 4 4M8 10.5H6.5A1.5 1.5 0 0 0 5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H16";
const PLUS = "M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8.5v7M8.5 12h7";

function Phone() {
  const col = [22, 50, 78, 106], row = [40, 72];
  const at = (i) => [col[i % 4], row[Math.floor(i / 4)]];
  const I = 22;
  const icon = (i, bg, glyph, extra) => { const [x, y] = at(i); return <g key={i} transform={`translate(${x} ${y})`}><rect width={I} height={I} rx="5.5" fill={bg} {...extra} />{glyph}</g>; };
  return (
    <svg viewBox="0 0 334 124" className="a2-art a2-ph" aria-hidden="true">
      <defs>
        <linearGradient id="a2-metal" x1="0" x2="1"><stop offset="0" stopColor="#A9BF5A" /><stop offset=".45" stopColor="#EEF6CF" /><stop offset="1" stopColor="#97AD4C" /></linearGradient>
        <linearGradient id="a2-wall" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#F1FBD9" /><stop offset=".5" stopColor="#D9F2E4" /><stop offset="1" stopColor="#C4E4F3" /></linearGradient>
        <linearGradient id="a2-beam" x1="0" x2="1"><stop offset="0" stopColor={LIME} stopOpacity=".65" /><stop offset=".7" stopColor={LIME} stopOpacity=".18" /><stop offset="1" stopColor={LIME} stopOpacity=".05" /></linearGradient>
        <radialGradient id="a2-glow"><stop offset="0" stopColor={LIME} stopOpacity=".55" /><stop offset="1" stopColor={LIME} stopOpacity="0" /></radialGradient>
        <linearGradient id="a2-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
        <linearGradient id="a2-cam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E5E7EB" /><stop offset="1" stopColor="#9CA3AF" /></linearGradient>
        <clipPath id="a2-scr"><rect x="15" y="11" width="118" height="150" rx="21" /></clipPath>
        <clipPath id="a2-zi"><rect x="106" y="72" width="22" height="22" rx="5.5" /></clipPath>
        <clipPath id="a2-big"><rect x="244" y="22" width="77" height="77" rx="18" /></clipPath>
      </defs>
      <rect x="7.5" y="36" width="3" height="12" rx="1.5" fill="#97AD4C" /><rect x="7.5" y="54" width="3" height="18" rx="1.5" fill="#97AD4C" /><rect x="137.5" y="44" width="3" height="24" rx="1.5" fill="#97AD4C" />
      <rect x="10.5" y="6.5" width="127" height="159" rx="25.5" fill="url(#a2-metal)" />
      <rect x="11.2" y="7.2" width="125.6" height="157.6" rx="24.8" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".7" />
      <rect x="12.6" y="8.6" width="122.8" height="154.8" rx="23.4" fill="#0A0C0F" />
      <g clipPath="url(#a2-scr)">
        <rect x="15" y="11" width="118" height="150" fill="url(#a2-wall)" />
        <text x="35" y="23" fill="#111" fontSize="6.6" fontWeight="600" textAnchor="middle" fontFamily="Space Grotesk,sans-serif">9:41</text>
        <rect x="56" y="14.5" width="36" height="11" rx="5.5" fill="#000" />
        <g fill="#111"><rect x="99" y="20.6" width="1.4" height="1.8" rx=".35" /><rect x="101" y="19.6" width="1.4" height="2.8" rx=".35" /><rect x="103" y="18.6" width="1.4" height="3.8" rx=".35" /><rect x="105" y="17.6" width="1.4" height="4.8" rx=".35" /></g>
        <path d="M107.9 19.1a4 4 0 0 1 5.4 0M109.1 20.4a2.3 2.3 0 0 1 3 0" fill="none" stroke="#111" strokeWidth=".9" strokeLinecap="round" /><circle cx="110.6" cy="21.7" r=".65" fill="#111" />
        <rect x="115.5" y="17.6" width="10.5" height="5" rx="1.4" fill="none" stroke="#111" strokeOpacity=".45" strokeWidth=".6" /><rect x="116.3" y="18.4" width="8" height="3.4" rx=".8" fill="#111" /><rect x="126.3" y="19.2" width=".8" height="1.8" rx=".4" fill="#111" fillOpacity=".45" />
        {icon(0, "#34C759", <><rect x="4" y="7" width="9.5" height="8" rx="2" fill="#fff" /><path d="M14.5 9.5l4-2.5v8l-4-2.5z" fill="#fff" /></>)}
        {icon(1, "#fff", <><text x="11" y="7" fill="#FF3B30" fontSize="4.6" fontWeight="700" textAnchor="middle" fontFamily="Space Grotesk,sans-serif">MON</text><text x="11" y="18" fill="#111" fontSize="11" fontWeight="500" textAnchor="middle" fontFamily="Space Grotesk,sans-serif">6</text></>)}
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
      <polygon points="133,74 246,30 246,91 133,92" fill="url(#a2-beam)" opacity=".7" />
      <rect x="0" y="84" width="150" height="42" fill="url(#a2-fade)" />
      <circle className="a2-pulse" cx="282.5" cy="60.5" r="56" fill="url(#a2-glow)" />
      <rect x="244" y="22" width="77" height="77" rx="18" fill="#0A0C0F" />
      <image href="/icons/icon-512.png" x="244" y="22" width="77" height="77" clipPath="url(#a2-big)" />
      <rect x="244" y="22" width="77" height="77" rx="18" fill="none" stroke={LIME} strokeWidth="1.5" strokeOpacity=".8" />
    </svg>
  );
}

// iOS Safari's bottom bar, drawn in HTML so the text uses the site's 'Space Grotesk' and lines up exactly.
const SafariArt = () => (
  <div className="a2-pic" aria-hidden="true">
    <div className="a2-url">
      <span className="a2-aa">AA</span>
      <span className="a2-dom"><svg width="7.8" height="9.5" viewBox="0 0 9 11"><path d="M2.2 4.6V3.3a2.3 2.3 0 0 1 4.6 0v1.3" fill="none" stroke="currentColor" strokeWidth="1.3" /><rect x=".5" y="4.4" width="8" height="6.1" rx="1.5" fill="currentColor" /></svg>zerobots.network</span>
      <Ico w={15} d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4.5h-4.5" />
    </div>
    <div className="a2-tb">
      <Ico d="M15 5l-7 7 7 7" /><span className="a2-off"><Ico d="M9 5l7 7-7 7" /></span>
      <Target><Ico w={22} sw={2} d={SHARE} /></Target>
      <Ico d="M7 4h10a2 2 0 0 1 2 2v15l-7-4-7 4V6a2 2 0 0 1 2-2z" /><Ico d="M8 8h11v11H8zM5 15V6a1 1 0 0 1 1-1h9" />
    </div>
  </div>
);

// iOS share list with the Add to Home Screen row.
const ShareArt = () => (
  <div className="a2-pic" aria-hidden="true">
    <div className="a2-list">
      <div className="a2-row"><span>Find on Page</span><Ico w={18} d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20" /></div>
      <div className="a2-row a2-on"><span>Add to Home Screen</span><Target><Ico w={22} sw={2} d={PLUS} /></Target></div>
    </div>
  </div>
);

const ios = () => (typeof navigator === "undefined" ? "safari" : /CriOS/.test(navigator.userAgent) ? "chrome" : /FxiOS/.test(navigator.userAgent) ? "firefox" : "safari");

export default function IosA2hs({ onClose }) {
  const card = useRef(null), x = useRef(null);
  const [fit, setFit] = useState({ k: 1, h: 0 });
  useEffect(() => {
    const fit = () => { const c = card.current; if (!c) return; setFit({ k: Math.min(1, (innerHeight - 20) / c.offsetHeight), h: c.offsetHeight }); };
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
          <p><span className="a2-n">01</span>{br === "safari" ? <>In your Safari browser menu, tap the <b>Share icon</b></> : <>In {br === "chrome" ? "Chrome" : "your browser"}, tap the <b>Share icon</b> in the address bar</>}</p>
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
