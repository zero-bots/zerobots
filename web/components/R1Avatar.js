"use client";
// R1 robot-face avatar (owner pick 2026-12-16): round white robot head, lime eyes, on a dark disc. Deterministic from the address.
// Identity (disc tint, antenna, ears, head shape) is fixed per wallet; eyes + mouth are the expression.
// live: the signed-in user's own avatar cycles 6 expressions every 4-6 s with a short blink; static when reduced motion or the tab is hidden.
import { useEffect, useState } from "react";
import { r1Parts, R1_CYCLE } from "../lib/rank";

const LIME = "#C6FF3D", INK = "#0B0E11", W = "#F2F4F7";
const Eyes = ({ k, blink }) => blink
  ? <><rect x="42" y="60" width="12" height="2" rx="1" fill={LIME} /><rect x="66" y="60" width="12" height="2" rx="1" fill={LIME} /></>
  : k === 0 ? <><circle cx="48" cy="61" r="6" fill={LIME} /><circle cx="72" cy="61" r="6" fill={LIME} /></>
  : k === 1 ? <><rect x="42" y="57" width="12" height="8" rx="4" fill={LIME} /><rect x="66" y="57" width="12" height="8" rx="4" fill={LIME} /></>
  : k === 2 ? <><path d="M42 63 Q48 54 54 63" stroke={LIME} strokeWidth="4" strokeLinecap="round" fill="none" /><path d="M66 63 Q72 54 78 63" stroke={LIME} strokeWidth="4" strokeLinecap="round" fill="none" /></>
  : <><circle cx="48" cy="61" r="6" fill={LIME} /><rect x="66" y="59" width="12" height="4" rx="2" fill={LIME} /></>;
const Mouth = ({ k }) => k === 0 ? <rect x="50" y="83" width="20" height="4" rx="2" fill={INK} />
  : k === 1 ? <path d="M50 82 Q60 90 70 82" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
  : k === 2 ? <>{[0, 1, 2, 3].map((i) => <rect key={i} x={48 + i * 6} y="82" width="4" height="6" rx="1" fill={INK} />)}</>
  : <circle cx="60" cy="85" r="3.5" fill={INK} />;

export function R1Face({ address, size = 34, eye, mouth, blink = false }) {
  const p = r1Parts(address), e = eye ?? p.eye, m = mouth ?? p.mouth;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false" style={{ display: "block", flex: "none" }}>
      <circle cx="60" cy="60" r="60" fill={p.tint} />
      <circle cx="60" cy="60" r="58.5" fill="none" stroke="#2B323C" strokeWidth="3" />
      {p.ant === 0 ? <><rect x="58" y="20" width="4" height="14" rx="2" fill={W} /><circle cx="60" cy="18" r="6" fill={LIME} /></>
        : p.ant === 1 ? <><rect x="44" y="22" width="4" height="12" rx="2" fill={W} /><rect x="72" y="22" width="4" height="12" rx="2" fill={W} /><circle cx="46" cy="20" r="4.5" fill={LIME} /><circle cx="74" cy="20" r="4.5" fill={LIME} /></>
        : <><path d="M60 34 V24 H70" stroke={W} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="72" cy="24" r="5" fill={LIME} /></>}
      {p.ear === 0 ? <><rect x="18" y="56" width="8" height="20" rx="4" fill={W} /><rect x="94" y="56" width="8" height="20" rx="4" fill={W} /></>
        : p.ear === 1 ? <><circle cx="23" cy="66" r="6" fill={LIME} /><circle cx="97" cy="66" r="6" fill={LIME} /></> : null}
      <rect x="26" y="34" width="68" height="62" rx={[26, 18, 34][p.head]} fill={W} />
      <rect x="34" y="46" width="52" height="30" rx="15" fill={INK} />
      <Eyes k={e} blink={blink} />
      <Mouth k={m} />
    </svg>);
}

export default function R1Avatar({ address, size = 34, live = false }) {
  const p = r1Parts(address);
  const [st, setSt] = useState({ i: -1, blink: false }); // -1 = the wallet's own default face
  useEffect(() => {
    if (!live || typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let t, b;
    const next = () => {
      t = setTimeout(() => {
        if (document.hidden) return next();
        setSt((s) => ({ ...s, blink: true }));
        b = setTimeout(() => { setSt((s) => ({ i: (s.i + 1) % R1_CYCLE.length, blink: false })); next(); }, 120);
      }, 4000 + Math.random() * 2000);
    };
    next();
    return () => { clearTimeout(t); clearTimeout(b); };
  }, [live]);
  const [e, m] = st.i < 0 ? [p.eye, p.mouth] : R1_CYCLE[st.i];
  return <R1Face address={address} size={size} eye={e} mouth={m} blink={st.blink} />;
}
