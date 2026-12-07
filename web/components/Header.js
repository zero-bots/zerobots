import Link from "next/link";
import Robot from "./Robot";

export default function Header({ solid = false }) {
  return (
    <header id="hd" className={solid ? "solid" : ""}>
      <div className="wrap">
        <Link href="/" className="row" style={{ gap: 12 }}><Robot size={24} /><span className="brand" style={{ fontSize: 17 }}>ZEROBOTS</span></Link>
        <nav>
          <Link href="/#how">How it works</Link>
          <Link href="/app">Quests</Link>
          <Link href="/#explorer">Explorer</Link>
          <Link href="/judges">For judges</Link>
          <a href="/skill.md">For AI agents</a>
        </nav>
        <Link href="/app" className="btn sm w cta">Connect wallet</Link>
      </div>
    </header>
  );
}
