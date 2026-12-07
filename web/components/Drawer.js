"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOverlay } from "../lib/overlay";

// Side drawer from the right (left in RTL): ✕, backdrop tap, swipe toward the edge, Esc and Back close it.
// Rendered in <body> so a parent's backdrop-filter or nav styles cannot trap or restyle it.
export default function Drawer({ open, onClose, label = "Menu", top, foot, children }) {
  const [host, setHost] = useState(null);
  const panel = useRef(null), x = useRef(null), drag = useRef(null);
  useEffect(() => setHost(document.body), []);
  useOverlay(open, onClose);
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement;
    const t = setTimeout(() => x.current?.focus({ preventScroll: true }), 50);
    const k = (e) => { // keep Tab inside the drawer
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll("a,button,[role=switch]")]; const a = f[0], z = f.at(-1);
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    addEventListener("keydown", k);
    return () => { clearTimeout(t); removeEventListener("keydown", k); back?.focus?.({ preventScroll: true }); };
  }, [open]);

  const sign = () => (document.documentElement.dir === "rtl" ? -1 : 1);
  const down = (e) => { if (e.pointerType !== "mouse") drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, on: false }; };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.x) * sign();
    if (!d.on) { if (Math.abs(e.clientY - d.y) > Math.abs(dx)) { drag.current = null; return; } if (dx < 8) return; d.on = true; }
    d.dx = Math.max(0, dx);
    panel.current.style.transition = "none"; panel.current.style.transform = `translateX(${sign() * d.dx}px)`;
  };
  const up = () => {
    const d = drag.current; drag.current = null; if (!d?.on) return;
    const w = panel.current.offsetWidth, v = d.dx / (performance.now() - d.t);
    panel.current.style.transition = ""; panel.current.style.transform = "";
    if (d.dx > w * 0.3 || v > 0.5) onClose();
  };

  if (!host) return null;
  return createPortal(
    <div className={`dr-root${open ? " on" : ""}`} aria-hidden={!open}>
      <div className="dr-scrim" onClick={onClose} role="presentation" />
      <div className="dr" ref={panel} role="dialog" aria-modal="true" aria-label={label} inert={open ? undefined : ""}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="dr-top">
          {top}
          <button type="button" ref={x} className="dr-x" aria-label="Close menu" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className="dr-body">{children}</div>
        {foot && <div className="dr-foot">{foot}</div>}
      </div>
    </div>, host);
}
