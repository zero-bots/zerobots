"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Social from "./Social";
import ThemeToggle from "./ThemeToggle";

// Phones/tablets: one menu button in the header; the sheet holds the page links, theme switch and social icons.
export const LINKS = [["/#how", "Guide"], ["/app", "Quests"], ["/#explorer", "Explorer"], ["/demo", "Demo"], ["/judges", "For judges"], ["/contracts", "Contracts"], ["/agents", "For agents"], ["/create", "Create a quest"]];

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);
  return (<>
    <button type="button" className="mmb" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
    {open && <>
      <div className="mm-scrim" onClick={() => setOpen(false)} />
      <nav className="mm" aria-label="Menu">
        <span className="mm-grab" />
        {LINKS.map(([h, t]) => <Link key={h} href={h} onClick={() => setOpen(false)}>{t}</Link>)}
        <div className="mm-row"><span>Light mode</span><ThemeToggle /></div>
        <Social className="mm-soc" size={20} />
      </nav>
    </>}
  </>);
}
