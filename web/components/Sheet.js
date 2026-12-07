"use client";
import { useRef } from "react";
import { useOverlay } from "../lib/overlay";

// Bottom sheet (phones) / centred card (desktop) with a sticky round ✕, backdrop tap, swipe down, Esc and Back to close.
export default function Sheet({ onClose, label, className = "", children, locked = false }) {
  const close = () => !locked && onClose();
  useOverlay(true, close);
  const el = useRef(null), d = useRef(null);
  const down = (e) => { if (e.pointerType !== "mouse" && el.current.scrollTop <= 0) d.current = { y: e.clientY, t: performance.now(), dy: 0 }; };
  const move = (e) => {
    if (!d.current) return;
    d.current.dy = Math.max(0, e.clientY - d.current.y);
    if (d.current.dy > 6) { el.current.style.transition = "none"; el.current.style.translate = `0 ${d.current.dy}px`; }
  };
  const up = () => {
    const x = d.current; d.current = null; if (!x) return;
    el.current.style.transition = ""; el.current.style.translate = "";
    if (x.dy > 110 || (x.dy > 30 && x.dy / (performance.now() - x.t) > 0.6)) close();
  };
  return (<>
    <div className="scrim" onClick={close} role="presentation" />
    <div ref={el} className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={label}>
      <div className="sh-hd" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <span className="grab" />
        <button type="button" className="sh-x" aria-label="Close" onClick={close} disabled={locked}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      {children}
    </div>
  </>);
}
