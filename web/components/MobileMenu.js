"use client";
import { InstallButton } from "./InstallApp";
import { useState } from "react";
import Drawer from "./Drawer";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { NAV } from "../lib/nav";
import Social from "./Social";
import ThemeToggle from "./ThemeToggle";
import LangPicker from "./Lang";

// Phones/tablets: the header's menu button opens a drawer from the right (left in RTL). Any link closes it.
export const I = {
  quests: "M6 3h12v18l-6-4-6 4z", explorer: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z", guide: "M4 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zm16 0h-7a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7z",
  demo: "M8 5v14l11-7z", judges: "M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7zm-3 9 2 2 4-4", agents: "M8 9h8v8H8zM12 5v4M6 13H4m16 0h-2M10 13h.01M14 13h.01",
  contracts: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6", create: "M12 5v14M5 12h14",
  hub: "M4 6h16M4 12h16M4 18h10", galxe: "M5 12h14m-5-5 5 5-5 5", embed: "m9 8-4 4 4 4m6-8 4 4-4 4", humans: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0 0-6m2 15a6 6 0 0 0-3-5",
  security: "M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7z", brand: "M12 3a9 9 0 0 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5zM7.5 12h.01M10 7.5h.01M15 7.5h.01", status: "M3 12h4l3-8 4 16 3-8h4", agentic: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z", doc: "M7 3h7l5 5v13H7zM14 3v5h5",
};
export const STATIC = /\.(md|txt)$|^\/agentic/; // plain files and the static /agentic site: full page load, not client routing
export const Ico = ({ d }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const close = () => setOpen(false);
  const here = (h) => !h.startsWith("/#") && (path === h || path?.startsWith(h + "/"));
  return (<>
    <button type="button" className={`mmb${open ? " x" : ""}`} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
      <span className="mmb-l" aria-hidden="true"><i /><i /><i /></span>
    </button>
    <Drawer open={open} onClose={close}
      top={<Link href="/" onClick={close} aria-label="ZeroBots home"><Logo height={22.25} className="zlogo" /></Link>}
      foot={<><div className="dr-row"><span>Light mode</span><ThemeToggle /></div><div className="dr-row"><span>Language</span><LangPicker up /></div><Social className="dr-soc" size={18} /></>}>
      <InstallButton className="dr-a dr-inst" label="Install the app on this phone" />
      {NAV.map(([g, links]) => (
        <div key={g} className="dr-g">
          <span className="dr-gh">{g}</span>
          {links.map(([h, t, d, ic]) => { const A = STATIC.test(h) ? "a" : Link; return (
            <A key={h} href={h} className={`dr-a dr-d${here(h) ? " cur" : ""}`} aria-current={here(h) ? "page" : undefined} onClick={close}>
              <span className="dr-i"><Ico d={I[ic]} /></span><span className="dr-t">{t}<small>{d}</small></span><span className="dr-chev" aria-hidden="true">›</span>
            </A>); })}
        </div>))}
    </Drawer>
  </>);
}
