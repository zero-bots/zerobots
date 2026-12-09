"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "../lib/nav";
import { useOverlay } from "../lib/overlay";
import { I, Ico, STATIC } from "./MobileMenu";

// Desktop header: "More" opens every page, grouped, over a dimmed and blurred page. Closes on a link, the backdrop,
// ✕ or Esc (useOverlay also locks the page scroll and makes Back close it); Tab stays inside the panel.
export default function MoreMenu() {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState(null);
  const btn = useRef(null), panel = useRef(null), x = useRef(null);
  const path = usePathname();
  const close = () => setOpen(false);
  useEffect(() => setHost(document.body), []);
  useEffect(() => setOpen(false), [path]);
  useOverlay(open, close);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => x.current?.focus({ preventScroll: true }), 30);
    const k = (e) => {
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll("a,button")]; const a = f[0], z = f.at(-1);
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    addEventListener("keydown", k);
    return () => { clearTimeout(t); removeEventListener("keydown", k); btn.current?.focus({ preventScroll: true }); };
  }, [open]);
  return (<>
    <button type="button" ref={btn} className={`mm-b${open ? " on" : ""}`} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" /></svg>
      More<svg className="mm-cv" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && host && createPortal(
      <div className="mm-root">
        <div className="mm-scrim" onClick={close} role="presentation" />
        <div className="mm-p" ref={panel} role="dialog" aria-modal="true" aria-label="All pages">
          <button type="button" ref={x} className="mm-x" aria-label="Close" onClick={close}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
          {NAV.map(([g, links]) => (
            <div key={g} className="mm-g">
              <span className="mm-h">{g}</span>
              {links.map(([h, t, d, ic]) => { const A = STATIC.test(h) ? "a" : Link; return (
                <A key={h} href={h} className="mm-a" onClick={close}>
                  <span className="mm-i"><Ico d={I[ic]} /></span><span className="mm-t"><b>{t}</b><small>{d}</small></span>
                </A>); })}
            </div>))}
        </div>
      </div>, host)}
  </>);
}
