import Link from "next/link";
import Robot from "./Robot";

export default function Header({ solid = false }) {
  return (
    <header id="hd" className={solid ? "solid" : ""}>
      <div className="wrap">
        <Link href="/" className="row" style={{ gap: 12, alignItems: "center" }}><Robot size={32} /><span className="brand" style={{ fontSize: 20, letterSpacing: ".08em", lineHeight: 1 }}>ZEROBOTS</span></Link>
        <nav>
          <Link href="/#how">How it works</Link>
          <Link href="/app">Quests</Link>
          <Link href="/#explorer">Explorer</Link>
          <Link href="/demo">Demo</Link>
          <Link href="/judges">For judges</Link>
          <Link href="/agents">For agents</Link>
        </nav>
        <Link href="/app?connect=1" className="btn sm w cta">Connect wallet</Link>
      </div>
    </header>
  );
}
