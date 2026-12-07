import Link from "next/link";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import Robot from "../components/Robot";
import { getStats } from "../lib/stats";

export const revalidate = 60;

// Logos come from each project's own site (web/public/eco). Projects without a published logo are left out.
const ECO = [
  ["pancakeswap.png", "PancakeSwap", "https://pancakeswap.finance"], ["venus.png", "Venus", "https://venus.io"],
  ["spaceid.ico", "SPACE ID", "https://space.id"], ["showofhands.png", "Show of Hands", "https://showofhands-jushou.netlify.app"],
  ["souk.svg", "Souk", "https://soukagent.xyz"], ["yellowslot.png", "Yellowslot", "https://yellowslot.pages.dev"],
];
const Logo = ({ f, n, s = 46 }) => <span className="ico logo" style={{ width: s, height: s }}><img src={`/eco/${f}`} alt={n} width={s - 12} height={s - 12} loading="lazy" /></span>;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

function Ring({ size, value, stroke, font }) {
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1B2029" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#C6FF3D" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x={size / 2} y={size / 2 + font * 0.36} textAnchor="middle" fontFamily="Space Grotesk" fontWeight="700" fontSize={font} fill="#F2F4F7">{value}</text>
    </svg>
  );
}

export default async function Home() {
  const s = await getStats();
  return (
    <>
      <Header />
      <Reveal />
      <div className="wrap hero">
        <div>
          <h1 className="ld" style={{ "--d": ".1s" }}>Zero bots.<br />Real players.<br /><span className="l">Proven on-chain.</span></h1>
          <p className="mute ld" style={{ fontSize: 19, marginTop: 22, maxWidth: "27em", "--d": ".25s" }}>
            Quests on BNB Chain where only Binance Agent ID holders count. Play from your wallet or let your AI do it. You approve every step.
          </p>
          <div className="ld" style={{ display: "flex", gap: 12, marginTop: 32, flexWrap: "wrap", "--d": ".4s" }}>
            <Link href="/app" className="btn w">Connect wallet</Link>
            <Link href="/app#ai" className="btn ghost">Use with my AI</Link>
          </div>
          <p className="dim ld" style={{ fontSize: 13, marginTop: 16, "--d": ".5s" }}>
            Free to play. Gas only. Agent ID required.
            {s ? ` · ${s.passes} Human Passes · ${s.checkIns} check-ins on mainnet` : ""}
          </p>
        </div>
        <div className="stage ld" style={{ "--d": ".2s" }}>
          <div className="phone">
            <span className="isl" />
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--lime)" }} /><b>you.ai</b><span className="dim" style={{ marginLeft: "auto" }}>Human Pass</span>
            </div>
            <div className="pc ring"><Ring size={74} value={60} stroke={8} font={21} /><div><b style={{ fontSize: 15 }}>HumanScore</b><div className="dim" style={{ fontSize: 12 }}>Readable by any dApp</div></div></div>
            <div className="pc">
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><b>Daily check-in</b><span style={{ color: "var(--lime)", fontWeight: 700 }}>5 days</span></div>
              <div className="days" style={{ marginTop: 10, gap: 4 }}>{DAYS.map((d, i) => <span key={i} className={i < 5 ? "on" : ""}>{d}</span>)}</div>
            </div>
            <div className="pc" style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <Logo f="pancakeswap.png" n="PancakeSwap" s={36} />
              <div style={{ flex: 1 }}><b style={{ fontSize: 13 }}>Swap once</b><div className="tx">verified <b>on-chain</b></div></div>
              <span style={{ fontSize: 12, color: "var(--lime)", fontWeight: 700 }}>+50</span>
            </div>
            <div className="pc" style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span className="ico logo" style={{ width: 36, height: 36 }}><Robot size={22} /></span>
              <div style={{ flex: 1 }}><b style={{ fontSize: 13 }}>Hackathon Explorer</b><div className="dim" style={{ fontSize: 12 }}>Use 3 apps</div></div>
            </div>
          </div>
          <div className="float glow-robot" style={{ left: 360, top: -10, "--r": "8deg" }}><Robot size={110} /></div>
          <div className="float chip" style={{ left: -50, top: 200, background: "var(--coral)", color: "#000", "--r": "-6deg", animationDelay: "-2s" }}>Bot wallet blocked</div>
          <div className="float chip" style={{ left: 350, top: 300, background: "var(--lime)", color: "#000", "--r": "5deg", animationDelay: "-4s" }}>+50 verified on-chain</div>
          <div className="float chip" style={{ left: -20, top: 500, background: "#11151B", border: "1px solid #2A313C", "--r": "-3deg", animationDelay: "-1s" }}><span className="dim" style={{ fontWeight: 500 }}>Agent ID</span> you.ai ✓</div>
        </div>
      </div>

      <section id="how"><div className="wrap">
        <h2 className="sh sr">Everything a real player needs.<br />One ZeroBots.</h2>
        <div className="bento">
          <div className="bx wide sr"><h3>Quests with proof</h3><p>A quest counts only when your wallet really sends the transaction. Clicking a button never counts.</p>
            <div className="pc" style={{ marginTop: 18, display: "flex", gap: 12, alignItems: "center", background: "#000" }}>
              <span className="ico" style={{ background: "#FF8A3D" }}>TX</span>
              <div style={{ flex: 1 }}><b>Use a hackathon app</b><div className="tx">found on BNB Chain · <b>verified tx</b></div></div>
              <span className="btn sm">Claim +30</span>
            </div>
          </div>
          <div className="bx tall sr" style={{ display: "flex", flexDirection: "column" }}><h3>HumanScore</h3><p>One number from 0 to 100 that any app can read on-chain.</p>
            <div style={{ margin: "auto" }}><Ring size={170} value={60} stroke={14} font={44} /></div></div>
          <div className="bx tall sr" id="explorer" style={{ display: "flex", flexDirection: "column" }}><h3>Hackathon Explorer</h3><p>Try 3 apps other teams built for Agent ID holders and earn the Explorer badge.</p>
            <div style={{ margin: "auto", display: "grid", gridTemplateColumns: "repeat(3,52px)", gap: 12 }}>
              {ECO.map(([f, n]) => <Logo key={f} f={f} n={n} s={52} />)}
            </div></div>
          <div className="bx sr"><h3>Daily check-in</h3><p>One tap a day keeps your streak.</p><div className="days">{DAYS.map((d, i) => <span key={i} className={i < 5 ? "on" : ""}>{d}</span>)}</div></div>
          <div className="bx coral sr"><h3>Bots stay out</h3><p>Wallets without an Agent ID can&apos;t play. Blocked so far:</p>
            <div style={{ font: "700 52px 'Space Grotesk'", color: "var(--coral)", marginTop: 14, letterSpacing: "-.03em" }}>{s ? s.blocked : "—"}</div></div>
        </div>
      </div></section>

      <section style={{ paddingTop: 20 }}><div className="wrap">
        <h2 className="sh sr">Explore the<br />Agent ID ecosystem</h2>
        <p className="sub sr">Quests point you to real apps on BNB Chain mainnet.</p>
        <div className="eco">{ECO.map(([f, n, u]) => <a key={f} href={u} target="_blank" rel="noreferrer" className="sr"><Logo f={f} n={n} />{n}</a>)}</div>
        <p className="dim sr" style={{ textAlign: "center", fontSize: 12, marginTop: 22 }}>Logos belong to their projects. Listed apps are independent.</p>
      </div></section>

      <section style={{ paddingTop: 40 }}><div className="wrap">
        <h2 className="sh sr">Two ways to play</h2>
        <div className="two">
          <div className="way sr"><h3 style={{ fontSize: 26 }}>In your wallet</h3><p className="mute" style={{ marginTop: 6 }}>Open ZeroBots in Binance Wallet. You see a simple preview before you approve.</p>
            <div className="pvc"><div><span>Action</span><b>Daily check-in</b></div><div><span>Cost</span><b>gas only</b></div><div><span>Safety</span><b style={{ color: "var(--lime)" }}>No tokens leave your wallet</b></div></div></div>
          <div className="way sr"><h3 style={{ fontSize: 26 }}>With your AI</h3><p className="mute" style={{ marginTop: 6 }}>Paste one line into Binance AI Pro or your own agent. It prepares the transaction and you approve.</p>
            <div className="code">baw contract-call preview<br />to&nbsp;&nbsp;&nbsp;<b>ZeroBots CheckIn</b><br />call checkIn() · value 0 BNB</div></div>
        </div>
      </div></section>

      <div className="final"><div className="wrap" style={{ position: "relative" }}>
        <div className="sr" style={{ display: "flex", justifyContent: "center" }}><Robot size={90} /></div>
        <h2 className="sh sr" style={{ marginTop: 26 }}>Prove you&apos;re real.</h2>
        <p className="sub sr">One Agent ID, one player.</p>
        <div className="sr" style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 30, flexWrap: "wrap" }}>
          <Link href="/app" className="btn w">Connect wallet</Link><Link href="/app#ai" className="btn ghost">Use with my AI</Link>
        </div>
      </div></div>
      <Footer />
    </>
  );
}
