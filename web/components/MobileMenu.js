"use client";
import { InstallButton } from "./InstallApp";
import { useState } from "react";
import Drawer from "./Drawer";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import Social from "./Social";
import ThemeToggle from "./ThemeToggle";
import LangPicker from "./Lang";

// Phones/tablets: the header's menu button opens a drawer from the right (left in RTL). Any link closes it.
const I = {
  quests: "M6 3h12v18l-6-4-6 4z", explorer: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z", guide: "M4 5h7a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zm16 0h-7a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h7z",
  demo: "M8 5v14l11-7z", judges: "M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7zm-3 9 2 2 4-4", agents: "M8 9h8v8H8zM12 5v4M6 13H4m16 0h-2M10 13h.01M14 13h.01",
  contracts: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6", create: "M12 5v14M5 12h14",
};
export const GROUPS = [
  ["Play", [["/app", "Quests", "quests"], ["/#explorer", "Explorer", "explorer"], ["/humans", "Humans Board", "judges"], ["/#how", "Guide", "guide"]]],
  ["Learn", [["/demo", "Demo", "demo"], ["/judges", "For judges", "judges"], ["/agents", "For agents", "agents"], ["/contracts", "Contracts", "contracts"], ["/create", "Create campaign", "create"]]],
];
export const LINKS = GROUPS.flatMap(([, l]) => l.map(([h, t]) => [h, t]));
const Ico = ({ d }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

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
      top={<Link href="/" onClick={close} aria-label="ZeroBots home"><Logo height={20} className="zlogo" /></Link>}
      foot={<><div className="dr-row"><span>Light mode</span><ThemeToggle /></div><div className="dr-row"><span>Language</span><LangPicker up /></div><Social className="dr-soc" size={18} /></>}>
      <Link href="/app" className="btn dr-cta" onClick={close}>Open the app</Link>
      <InstallButton className="dr-a dr-inst" label="Install the app on this phone" />
      {GROUPS.map(([g, links]) => (
        <div key={g} className="dr-g">
          <span className="dr-gh">{g}</span>
          {links.map(([h, t, ic]) => (
            <Link key={h} href={h} className={`dr-a${here(h) ? " cur" : ""}`} aria-current={here(h) ? "page" : undefined} onClick={close}>
              <span className="dr-i"><Ico d={I[ic]} /></span>{t}<span className="dr-chev" aria-hidden="true">›</span>
            </Link>))}
        </div>))}
    </Drawer>
  </>);
}
