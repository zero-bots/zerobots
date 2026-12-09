"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { NAV } from "../lib/nav";

// Desktop header: "More" opens a panel with every page, grouped, one line each. Closes on a link, outside click or Escape.
export default function MoreMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector("button")?.focus(); } };
    addEventListener("pointerdown", out); addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="mm" ref={box}>
      <button type="button" className="mm-b" aria-expanded={open} aria-controls="mm-p" onClick={() => setOpen((o) => !o)}>
        More<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="mm-p" id="mm-p">
          {NAV.map(([g, links]) => (
            <div key={g} className="mm-g">
              <span className="mm-h">{g}</span>
              {links.map(([h, t, d]) => (
                <a key={h} href={h} className="mm-a" onClick={() => setOpen(false)}><b>{t}</b><small>{d}</small></a>))}
            </div>))}
        </div>)}
    </div>
  );
}
