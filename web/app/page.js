import { InstallButton } from "../components/InstallApp";
import Link from "next/link";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";
import Robot from "../components/Robot";
import Tile from "../components/Tile";
import HeroPhone from "../components/HeroPhone";
import Social from "../components/Social";
import Perks from "../components/Perks";
import { getStats, orKeepPage } from "../lib/stats";
import { agentWallets } from "../lib/agentWallets";
import { listCampaigns } from "../lib/campaign";
import { configured } from "../lib/chain";
import { PARTNERS } from "../lib/partners";
import { isEnded } from "../lib/campaignEnd";

export const revalidate = 60;

// Original 3D brand objects (rendered offline by tools/3d) around the straight phone: [name, left, top, size, parallax depth, bob delay]
const O3D = [ // three objects, Keeper-style: top-right over the phone corner, mid-left on the phone edge, bottom-right
  ["robot", 332, 4, 128, 1.4, "0s"], ["shield", 44, 262, 114, 1, "-2s"], ["coin", 338, 470, 108, 1.8, "-4s"],
];
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

function Ring({ size, value, stroke, font }) {
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "var(--track)" }} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#C6FF3D" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x={size / 2} y={size / 2 + font * 0.36} textAnchor="middle" fontFamily="Space Grotesk" fontWeight="700" fontSize={font} style={{ fill: "var(--ink)" }}>{value}</text>
    </svg>
  );
}

export default async function Home() {
  const [s, camps, aw] = await Promise.all([getStats().then(orKeepPage), configured() ? listCampaigns().catch(() => orKeepPage(null) || []) : [], agentWallets()]);
  // Only apps whose campaign is live are shown (apps without a campaign stay). Chain not answering: fall back to our own end list.
  const on = (id) => (camps.length ? camps.some((c) => c.id === id && c.live) : !isEnded(id));
  const apps = PARTNERS.filter((p) => p.quest == null || on(p.quest)), quests = apps.filter((p) => p.quest != null);
  const liveCamps = camps.filter((c) => c.live), nq = new Set(quests.map((p) => p.quest)).size, ex = quests[0];
  const rows = apps.length > 7 ? [apps.slice(0, 5), apps.slice(5)] : null; // too few to fill a moving row: a still one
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
            <Link href="/app?connect=1" className="btn w">Connect wallet</Link>
            <Link href="/app#ai" className="btn ghost">Use with my AI</Link>
          </div>
          <p className="dim ld" style={{ fontSize: 13, marginTop: 16, "--d": ".5s" }}>Free to play · Gas only · Agent ID required</p>
          {(aw || s) && <a className="ld hstat" href="/judges#live" style={{ "--d": ".55s" }}><i aria-hidden="true" />
            <span className="hs-g"><b data-no-i18n>{aw ? aw.wallets : s.passes}</b> <span>real humans</span></span>
            {s && <span className="hs-g"><span aria-hidden="true">·</span> <b data-no-i18n>{s.checkIns}</b> <span>check-ins on mainnet</span></span>}</a>}
          <div className="ld hsocial" style={{ "--d": ".6s" }}><span className="dim">Follow</span><Social size={18} /></div>
          <div className="ld hinst" style={{ "--d": ".65s" }}><InstallButton className="btn sm ghost" label="Install the app" /></div>
        </div>
        <div className="stage ld" style={{ "--d": ".2s" }}>
          <HeroPhone />
          {O3D.map(([n, x, y, size, d, delay]) => (
            <span key={n} className={`o3d o3d-${n}`} style={{ left: x, top: y, width: size, "--depth": d }} aria-hidden="true">
              <img src={`/3d/${n}.webp`} alt="" width={size} height={size} fetchPriority={n === "robot" ? "high" : "auto"} style={{ animationDelay: delay }} />
            </span>))}
        </div>
      </div>

      <section id="how"><div className="wrap">
        <h2 className="sh sr">Everything a real player needs.<br />One ZeroBots.</h2>
        <div className="bento">
          <div className="bx wide sr"><h3>Quests with proof</h3><p>A quest counts only when your wallet really sends the transaction. Clicking a button never counts.</p>
            <div className="pc qrow" style={{ marginTop: 18, display: "flex", gap: 12, alignItems: "center" }}>
              {ex && <Tile p={ex} size={46} />}
              <div className="qt"><b>{ex ? camps.find((c) => c.id === ex.quest)?.name || ex.name : "Daily check-in"}</b><div className="tx">found on BNB Chain · <b>verified tx</b></div></div>
              <Link href={ex ? `/app?quest=${ex.quest}` : "/app"} className="btn sm">{ex ? "Open quest" : "Open the app"}</Link>
            </div>
          </div>
          <div className="bx tall sr" style={{ display: "flex", flexDirection: "column" }}><h3>HumanScore</h3><p>One number from 0 to 100 that any app can read on-chain.</p>
            <div style={{ margin: "auto" }}><Ring size={170} value={60} stroke={14} font={44} /></div></div>
          <div className="bx sr" style={{ position: "relative" }}><img className="bx3d" src="/3d/flame.webp" alt="" width="84" height="84" /><h3>Daily check-in</h3><p>One tap a day keeps your streak.</p><div className="days">{DAYS.map((d, i) => <span key={i} className={i < 5 ? "on" : ""}>{d}</span>)}</div></div>
          <div className="bx wide sr" id="explorer" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div><h3>Ecosystem Explorer</h3><p>Try real apps on BNB Chain. Only real transactions count.</p></div>
            {!rows ? <div className="mq-still" aria-label="Ecosystem apps">{apps.map((p) => <a key={p.slug} href={p.url} target="_blank" rel="noreferrer" title={`${p.name} · ${p.what}`}><Tile p={p} size={46} /></a>)}</div>
            : <div className="mq" aria-label="Ecosystem apps">
              {rows.map((row, r) => (
                <div key={r} className={`mq-row${r ? " rev" : ""}`}>
                  {[...row, ...row, ...row, ...row].map((p, i) => (
                    <a key={i} href={p.url} target="_blank" rel="noreferrer" title={`${p.name} · ${p.what}`} className={i >= row.length ? "dup" : ""} aria-hidden={i >= row.length || undefined} tabIndex={i >= row.length ? -1 : undefined}><Tile p={p} size={46} /></a>))}
                </div>))}
            </div>}
            <div className="row" style={{ marginTop: "auto", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <span className="dim" style={{ fontSize: 14 }}>{nq ? <><span data-no-i18n>{nq}</span> <span>{nq === 1 ? "ecosystem quest live" : "ecosystem quests live"}</span></> : "No live ecosystem quests right now"}</span>
              <Link href="/app#quests" className="btn sm">See all quests</Link>
            </div>
          </div>
          <div className="bx coral sr" style={{ position: "relative" }}><img className="bx3d" src="/3d/shield.webp" alt="" width="84" height="84" /><h3>Bots stay out</h3><p>Wallets without an Agent ID can&apos;t play. Blocked so far:</p>
            <div style={{ font: "700 52px 'Space Grotesk'", color: "var(--coral)", marginTop: 14, letterSpacing: "-.03em" }}>{s ? s.blocked : "—"}</div></div>
        </div>
      </div></section>

      <section style={{ paddingTop: 20 }}><div className="wrap">
        <h2 className="sh sr">Explore the<br />Agent ID ecosystem</h2>
        <p className="sub sr">Quests point you to real apps on BNB Chain mainnet. Only a real transaction from your wallet counts.</p>
        <div className="pgrid">{apps.map((p) => (
          <div key={p.slug} className="xcard sr">
            <a href={p.url} target="_blank" rel="noreferrer" style={{ display: "contents" }}><Tile p={p} /><span className="pn2">{p.name}</span></a>
            <span className="pw">{p.what}</span>
            {p.quest != null ? <Link href={`/app?quest=${p.quest}`} className="pq">Quest →</Link> : <span className="pq off">No quest yet</span>}
          </div>))}</div>
        <p className="dim sr" style={{ textAlign: "center", fontSize: 12, marginTop: 22 }}>Logos belong to their projects. Listed apps are independent.</p>
      </div></section>

      <section style={{ paddingTop: 40 }}><div className="wrap">
        <h2 className="sh sr">Two ways to play</h2>
        <div className="two">
          <div className="way sr"><h3 style={{ fontSize: 26 }}>In your wallet</h3><p className="mute" style={{ marginTop: 6 }}>Open ZeroBots in Binance Wallet. You see a simple preview before you approve.</p>
            <div className="pvc"><div><span>Action</span><b>Daily check-in</b></div><div><span>Cost</span><b>gas only</b></div><div><span>Safety</span><b style={{ color: "var(--lime)" }}>No tokens leave your wallet</b></div></div></div>
          <div className="way sr"><h3 style={{ fontSize: 26 }}>With your AI</h3><p className="mute" style={{ marginTop: 6 }}>Paste one line into Binance AI Pro or your own agent. It prepares the transaction and you approve.</p>
            <p className="wp-warn" style={{ marginTop: 8 }}>Use Binance AI Pro, not the regular Binance AI assistant chat: that one can&apos;t use your Agentic Wallet.</p>
            <div className="code">baw contract-call preview<br />to&nbsp;&nbsp;&nbsp;<b>ZeroBots CheckIn</b><br />call checkIn() · value 0 BNB</div></div>
        </div>
      </div></section>

      <section id="perks" style={{ paddingTop: 40 }}><div className="wrap">
        <h2 className="sh sr" style={{ maxWidth: 760, marginInline: "auto" }}>HumanScore Perks</h2>
        <p className="sub sr">Ecosystem apps can reward verified humans by HumanScore, read on-chain. Slots are open now.</p>
        <div className="sr" style={{ marginTop: 26 }}><Perks /></div>
      </div></section>

      <section id="projects" style={{ paddingTop: 40 }}><div className="wrap">
        <h2 className="sh sr" style={{ maxWidth: 760, marginInline: "auto" }}>Run a campaign for Agent ID holders</h2>
        <p className="sub sr">One Agent ID, one player: your quest reaches real people, not bot farms.</p>
        <ol className="hiw sr">
          <li><i>1</i><b>Fill in your campaign</b><span className="mute">Send a request, or connect a creator wallet that is already approved.</span></li>
          <li><i>2</i><b>ZeroBots reviews it</b><span className="mute">We check it and approve your wallet on-chain.</span></li>
          <li><i>3</i><b>You publish</b><span className="mute">It shows up on ZeroBots by itself and players can start right away.</span></li>
        </ol>
        <div className="lp-ban sr"><b>Building on BNB Chain? Need real Agent ID users?</b><span className="mute">Open a free campaign pointing at your contract. Your campaign page shows the proof: unique Agent ID players, blocked bots, completions per task.</span></div>
        {liveCamps.length > 0 && <div className="lp-camps sr" aria-label="Live campaigns">{liveCamps.map((c) => <Link key={c.id} href={`/c/${c.id}`} className="lp-camp"><span className={c.live ? "on" : ""} aria-hidden="true" /><b className="lp-cn">{c.name}</b></Link>)}</div>}
        <div className="sr" style={{ display: "flex", justifyContent: "center", marginTop: 26 }}><a className="btn" href="/create">Create campaign</a></div>
      </div></section>

      <div className="final"><div className="wrap" style={{ position: "relative" }}>
        <div className="sr" style={{ display: "flex", justifyContent: "center" }}><Robot size={90} className="rb-t" /></div>
        <h2 className="sh sr" style={{ marginTop: 26 }}>Prove you&apos;re real.</h2>
        <p className="sub sr">One Agent ID, one player.</p>
        <div className="sr" style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 30, flexWrap: "wrap" }}>
          <Link href="/app?connect=1" className="btn w">Connect wallet</Link><Link href="/app#ai" className="btn ghost">Use with my AI</Link>
        </div>
      </div></div>
      <Footer />
    </>
  );
}
