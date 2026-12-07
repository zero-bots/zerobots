import Link from "next/link";
import Logo from "./Logo";
import Social from "./Social";
import ThemeToggle from "./ThemeToggle";
import MobileMenu from "./MobileMenu";
import LangPicker from "./Lang";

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
          <Link href="/contracts">Contracts</Link>
          <Link href="/agents">For agents</Link>
        </nav>
        <Social className="hsoc" size={17} />
        <LangPicker className="hlp" />
        <ThemeToggle className="htgl" />
        <Link href="/app?connect=1" className="btn sm w cta"><span className="cta-l">Connect wallet</span><span className="cta-s">Connect</span></Link>
        <MobileMenu />
      </div>
    </header>
  );
}
