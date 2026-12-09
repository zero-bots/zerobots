import Link from "next/link";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import MobileMenu from "./MobileMenu";
import LangPicker from "./Lang";
import HelpButton from "./HelpButton";
import MoreMenu from "./MoreMenu";

export default function Header({ solid = false }) {
  return (
    <header id="hd" className={solid ? "solid" : ""}>
      <div className="wrap">
        <Link href="/" className="row" style={{ alignItems: "center" }} aria-label="ZeroBots home"><Logo /></Link>
        <nav>
          <Link href="/#how">Guide</Link>
          <Link href="/app">Quests</Link>
          <Link href="/#explorer">Explorer</Link>
          <Link href="/create">For projects</Link>
          <Link href="/judges">For judges</Link>
          <Link href="/agents">For agents</Link>
          <MoreMenu />
        </nav>
        <LangPicker className="hlp" />
        <ThemeToggle className="htgl" icon />
        <Link href="/app?connect=1" className="btn sm w cta"><span className="cta-l">Connect wallet</span><span className="cta-s">Connect</span></Link>
        <HelpButton />
        <MobileMenu />
      </div>
    </header>
  );
}
