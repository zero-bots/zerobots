import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { ADDR } from "../../lib/chain";
import { judgeStats, TARGET_WALLETS } from "../../lib/judgeStats";
import { CopyBtn } from "../agents/AgentsClient";
import "../agents/agents.css";
import { agentWallets } from "../../lib/agentWallets";
import { orKeepPage } from "../../lib/stats";
import GoalRing from "../../components/GoalRing";
import BotBox from "./BotBox";
import { TRUST as P } from "../../lib/contracts";
import LH from "../../lib/lighthouse.json";
import { latestPasses } from "../../lib/humans";
import { short } from "../../lib/rank";

export const revalidate = 60;
export const metadata = { title: "For judges · ZeroBots" };

const GH = "https://github.com/zero-bots/zerobots";
const C = [
  ["HumanPass", ADDR.pass, "Soulbound pass. mint() only if the wallet holds a Binance Agent ID; others are blocked and counted."],
  ["CheckIn", ADDR.checkIn, "Daily on-chain check-in, re-checks Agent ID every time."],
  ["QuestRegistry", ADDR.registry, "Quests. CONTRACT_CALL tasks need an attestation that the wallet really sent the tx (Proof-of-Action)."],
  ["Badges", ADDR.badges, "Soulbound ERC-1155 badges, minted only by QuestRegistry."],
  ["HumanScore", ADDR.score, "Public isHuman / scoreOf for any dApp. Formula is an on-chain constant (RULES, RULES_HASH)."],
  ["ZBTestToken (ZBTEST)", "0x98cb7011a1F363DC34F6310a76775De712f3965E", "Our own test token (no value). claim() reverts unless HumanScore.isHuman(caller)."],
  ["AgentIdVerifier", "0xBB11fEe62066A90B33B8FAd547cdF5C547712647", "The gate: Agent ID balanceOf(wallet) > 0."],
  ["Agent ID (Binance, external)", ADDR.agentId, "Read-only. Non-transferable ERC-721 on BNB Chain."],
];
const VERIFY = `node --input-type=module -e "import{createPublicClient,http,parseAbi,keccak256,toBytes}from'viem';import{bsc}from'viem/chains';const c=createPublicClient({chain:bsc,transport:http()});const a=parseAbi(['function RULES() view returns (string)','function RULES_HASH() view returns (bytes32)']);const r=await c.readContract({address:'${ADDR.score}',abi:a,functionName:'RULES'});console.log(r);console.log(keccak256(toBytes(r))===await c.readContract({address:'${ADDR.score}',abi:a,functionName:'RULES_HASH'})?'match':'MISMATCH')"`;

const PREVIEW = "✓ to CheckIn 0xa924…0753 · checkIn() · value 0 BNB · approvals: none · authorityChanges: none → AI: Execute step 1? (yes/no) → you: yes";
const BAW = [
  ["Agent ID check", "baw wallet agent-id --json", "Only Agent ID holders play; the AI checks the player's own wallet"],
  ["Ready to sign", "baw wallet settings --json · baw wallet tx-lock --binanceChainId 56 --json", "Developer Mode on, quota left, no pending or locked transaction"],
  ["Every transaction", "baw contract-call preview → execute", "Preview first (value 0, no approvals), then \"Execute step N? (yes/no)\""],
  ["Find my quest tx", "baw wallet tx-history --binanceChainId 56 --json", "No hash to paste: the AI finds the ecosystem tx, ZeroBots checks it on-chain"],
  ["My badges", "baw wallet nft --binanceChainId 56 --json", "Shows the Human Pass and soulbound badges"],
  ["Clean wallet", "baw approvals list · detail · revoke", "Review old token approvals; revoke only after the player says yes"],
  ["Verify (optional)", "baw sign-message preview → execute (EIP-712)", "Free signature, no transaction, shows Verified ✓"],
];

// "What's new since 7 Dec" (first submission): newest first, every link opens something live.
const NEW = [
  ["9 Dec", [
    ["Daily Hub says why an ecosystem app can't run today (\"Already done today\", \"Needs its miner NFT first\") and lists the ready ones first", "/app?demo=1&hub=1"],
    ["The app greets players by their on-chain Agent ID name", "/app?demo=1"],
    ["First-visit 3-step tour, a \"My AI showed an error\" helper and tap-to-explain words in 7 languages", "/app?demo=1"],
    ["Time and effort on every quest (\"about 2 min · 2 tasks · gas only\")", "/c/7"],
    ["Uptime check of every page every 10 minutes, shown on the status page", "/status"],
  ]],
  ["8 Dec", [
    ["Campaign pages with Proof of real users, a leaderboard and a CSV export", "/c/7"],
    ["Projects build their own quest in 4 steps", "/create"],
    ["Season 0: First 100 humans (badge only) and the ZBTEST token that only verified humans can claim", "/contracts"],
    ["Daily Hub: ecosystem apps' daily check-ins with a gas pre-check", "/app?demo=1&hub=1"],
    ["Real Humans Board, live status page and Lighthouse scores", "/humans"],
    ["Telegram bot that checks a player joined a group, and opens the app as a Mini App", "https://t.me/zero_bots_bot"],
    ["OnlyHuman kit: one modifier for any contract to accept only verified humans", `${GH}/blob/main/contracts/kit/OnlyHuman.sol`],
    ["Installable app on iPhone and Android (Add to Home Screen)", "/app"],
  ]],
];
const TX = "https://bscscan.com/tx/0x29d3c8f16aeab34cf9536803e0afb10b603b6aacb4f36d0919c428473ed5c088";
// Judging criteria -> where to check it. Every link points at code or chain data that exists today.
const EVIDENCE = [
  ["Agent ID depth", 30, "The Agent ID is checked on-chain at mint and again on every check-in and claim.", [["AgentIdVerifier.sol", `${GH}/blob/main/contracts/AgentIdVerifier.sol`], ["HumanPass.sol (mint gate)", `${GH}/blob/main/contracts/HumanPass.sol`], ["A real mainnet mint", TX]]],
  ["Practicality", 25, "Any player with an Agentic Wallet can play today; any app can read HumanScore.", [["Live demo wallet", "/app?demo=1"], ["skill.md for agents", "/skill.md"], ["HumanScore.sol", `${GH}/blob/main/contracts/HumanScore.sol`]]],
  ["Completion", 25, "Six contracts on mainnet with verified source, tests and a daily smoke test.", [["Contracts and selectors", "/contracts"], ["Contract tests", `${GH}/blob/main/test/ZeroBots.test.js`], ["Smoke test runs", `${GH}/actions`]]],
  ["Innovation", 20, "Quests count only real transactions, attested by the server and checked on-chain.", [["QuestRegistry.sol", `${GH}/blob/main/contracts/QuestRegistry.sol`], ["Attestation code", `${GH}/blob/main/web/lib/attest.js`], ["Agents page", "/agents"]]],
];

export default async function Judges() {
  const [s, aw, recent] = await Promise.all([judgeStats().then(orKeepPage), agentWallets(), latestPasses()]);
  const ago = (t) => { const m = Math.max(1, Math.round((Date.now() / 1000 - t) / 60)); return m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  return (
    <>
      <Header solid />
      <main className="wrap ag">
        <h1>For judges</h1>
        <p className="mute lead">ZeroBots is an anti-bot quest layer on BNB Chain: Binance Agent ID is the only way in, so one Agent ID is one player. Every action re-checks the Agent ID on-chain, quests count only real transactions, and HumanScore lets any app reuse the result.</p>

        {aw && <div style={{ marginTop: 14 }}><GoalRing n={aw.wallets} target={aw.target} label="Agent ID wallets hold a Human Pass" /></div>}

        <nav className="jbar" aria-label="On this page">{[["#try", "Try it"], ["#criteria", "Criteria"], ["#bot", "Try to be a bot"], ["#live", "Live numbers"], ["#contracts", "Contracts"], ["#new", "What's new"]].map(([h, t]) => <a key={h} href={h}>{t}</a>)}</nav>

        <h2 className="h2" id="try">Try it in 3 steps</h2>
        <div className="steps">
          <article className="step"><h3><span className="n">01</span>Open the demo</h3><p><a className="l" href="/demo">Watch the 1-minute video</a>, or with no wallet open <a className="l" href="/app?demo=1">zerobots.network/app?demo=1</a> shows a real mainnet wallet, read-only.</p></article>
          <article className="step"><h3><span className="n">02</span>Play with an Agent ID wallet</h3><p>Paste your Agentic Wallet address on <a className="l" href="/app">/app</a>, press Today&apos;s combo, paste the message into Binance AI Pro and approve each step.</p></article>
          <article className="step"><h3><span className="n">03</span>Let an agent do it</h3><p>Tell any agent: “Read https://zerobots.network/skill.md and do my ZeroBots daily for 0x…”. See <a className="l" href="/agents">/agents</a>.</p></article>
        </div>

        <h2 className="h2" id="criteria">Criteria to evidence</h2>
        <div className="eps ev">{EVIDENCE.map(([n, w, d, links]) => (
          <div key={n} className="ep"><p><b>{n}</b> <span className="dim">· {w}%</span></p><p className="mute">{d}</p>
            <ul className="evl">{links.map(([t, u]) => <li key={u}><a className="l" href={u} {...(u.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{t}</a></li>)}</ul></div>))}
        </div>

        <h2 className="h2" id="bot">Try to be a bot</h2>
        <p className="mute" style={{ marginTop: 6 }}>Paste any wallet. We simulate the Human Pass mint from it on mainnet and tell you what the contract would do.</p>
        <BotBox />

        <h2 className="h2">Built on the Binance Agentic Wallet</h2>
        <p className="mute" style={{ marginTop: 6 }}>The AI uses only commands from the official <code>baw</code> skill. Every transaction is previewed and runs only after the player replies yes.</p>
        <div className="tbl" tabIndex={0} role="region" aria-label="Table"><table className="stk"><thead><tr><th>Step</th><th>baw command</th><th>Why</th></tr></thead>
          <tbody>{BAW.map(([a, b, c]) => <tr key={a}><td data-l="Step"><b>{a}</b></td><td data-l="baw command"><code>{b}</code></td><td data-l="Why">{c}</td></tr>)}</tbody></table></div>
        <p className="mute" style={{ marginTop: 14 }}>What a ZeroBots preview looks like. Anything else (a value, an approval, an authority change) means stop:</p>
        <div className="prompt" style={{ marginTop: 8 }}><code style={{ fontSize: 12 }}>{PREVIEW}</code></div>

        <h2 className="h2" id="live">Live on BNB Chain mainnet</h2>
        <p className="mute" style={{ marginTop: 6 }}>Read from contract counters every minute. All contracts were deployed inside the submission window (from 18/11/2026 08:00 UTC), so every number counts.</p>
        {s ? <>
          <div className="eps">
            <div className="ep"><p className="mute">Agent ID wallets with a Human Pass</p><div className="big">{aw ? aw.wallets : s.agentIdWallets} {(aw ? aw.wallets : s.agentIdWallets) >= TARGET_WALLETS ? <span className="l" style={{ fontSize: "0.45em" }}>passed the {TARGET_WALLETS} goal ✓</span> : <span className="dim">/ {TARGET_WALLETS}</span>}</div>
              <div className="prog"><i style={{ width: `${Math.min(100, Math.round(((aw ? aw.wallets : s.agentIdWallets) / TARGET_WALLETS) * 100))}%` }} /></div></div>
            <div className="ep"><p className="mute">Bot attempts blocked</p><div className="big" style={{ color: "var(--coral)" }}>{s.blocked}</div></div>
            {Object.entries(s.txs).map(([k, v]) => <div key={k} className="ep"><p className="mute">{k} (txs)</p><div className="big">{v}</div></div>)}
            <div className="ep"><p className="mute">Live quests</p><div className="big">{s.campaigns}</div></div>
          </div>
        </> : <p className="dim" style={{ marginTop: 12 }}>Chain is not answering right now. Refresh in a minute.</p>}

        {recent?.length ? <>
          <h3 style={{ marginTop: 22 }}>Latest Human Passes</h3>
          <ol className="jt-line">{recent.map((x) => <li key={x.id}><b>Pass #{x.id}</b> <span className="mute">minted by</span> {x.address ? <a className="l" href={`/u/${x.address}`}><code>{short(x.address)}</code></a> : "?"} <span className="dim xs">· {ago(x.at)}</span></li>)}</ol>
          <p className="dim xs">Read from HumanPass.mintedAt on every refresh. All humans: <a className="l" href="/humans">Real Humans Board</a></p>
        </> : null}

        <h2 className="h2">Used by</h2>
        <p className="mute" style={{ marginTop: 6 }}>Honest list: so far only our own demos call HumanScore.isHuman() on-chain. No outside project uses it yet.</p>
        <div className="eps">
          <div className="ep"><b>ZBTEST test token</b><p className="mute">claim() checks isHuman(caller) on-chain before minting 1000 ZBTEST once. No value, not for sale.</p>{s?.zbtestClaims != null && <div className="big">{s.zbtestClaims} <span className="dim xs">claims</span></div>}</div>
          <div className="ep"><b>Season 0: First 100 humans</b><p className="mute">Quest 7: hold a Human Pass + 2-day check-in streak. Badge only, no prize.</p>{s?.season0 != null && <div className="big">{s.season0} <span className="dim">/ 100</span></div>}<a className="l" href="/c/7">Open quest</a></div>
        </div>

        <h2 className="h2">Verify the score yourself</h2>
        <p className="mute" style={{ marginTop: 6 }}>The HumanScore formula is a string constant inside the contract. Its keccak256 must equal the on-chain RULES_HASH.</p>
        {s && <div className="ep" style={{ marginTop: 14 }}>
          <p style={{ color: "var(--ink)" }}>{s.rules}</p>
          <p className="mute" style={{ marginTop: 10 }}>On-chain RULES_HASH <code>{s.rulesHash}</code></p>
          <p className="mute">keccak256(RULES) <code>{s.computedHash}</code> {s.rulesHash === s.computedHash ? <b className="l">✓ match</b> : <b style={{ color: "var(--coral)" }}>✗ mismatch</b>}</p>
          <div className="prompt" style={{ marginTop: 14 }}><code style={{ fontSize: 12 }}>{VERIFY}</code><CopyBtn text={VERIFY} big /></div>
          <p className="dim xs">Run it in any folder with <code>npm i viem</code>. Or open HumanScore on BscScan, Read Contract, RULES and RULES_HASH.</p>
        </div>}

        <h2 className="h2">Speed and accessibility (Lighthouse)</h2>
        <p className="mute" style={{ marginTop: 6 }}>Real Lighthouse runs on the live site, 8 Dec 2026 (<code>scripts/lighthouse.mjs</code>). Live health of the RPC, contracts and API: <a className="l" href="/status">/status</a> · All humans: <a className="l" href="/humans">Real Humans Board</a></p>
        <div className="tbl" tabIndex={0} role="region" aria-label="Lighthouse scores"><table className="stk">
          <thead><tr><th>Page</th><th>Device</th><th>Performance</th><th>Accessibility</th><th>Best practices</th><th>SEO</th><th>Largest paint</th></tr></thead>
          <tbody>{LH.map((r) => <tr key={r.page + r.form}><td data-l="Page"><a className="l" href={r.page}>{r.page}</a></td><td data-l="Device">{r.form === "mobile" ? "Phone" : "Computer"}</td><td data-l="Performance"><b>{r.perf}</b></td><td data-l="Accessibility"><b>{r.a11y}</b></td><td data-l="Best practices">{r.bp}</td><td data-l="SEO">{r.seo}</td><td data-l="Largest paint">{r.lcp}</td></tr>)}</tbody>
        </table></div>

        <h2 className="h2" id="contracts">Contracts (verified source on BscScan and Sourcify)</h2>
        <p className="mute" style={{ marginTop: 6 }}>Each function a player calls, with its selector: <a className="l" href="/contracts">zerobots.network/contracts</a></p>
        <div className="eps">{C.map(([n, a, d]) => (
          <div key={n} className="ep"><b>{n}</b><p className="mute">{d}</p>
            {a && <a className="tx tx-addr" style={{ display: "block", marginTop: 8, overflowWrap: "anywhere" }} href={`https://bscscan.com/address/${a}#code`} target="_blank" rel="noreferrer"><code>{a}</code></a>}</div>))}
        </div>

        <h2 className="h2">Who is trusted with what</h2>
        <div className="tbl" tabIndex={0} role="region" aria-label="Table"><table className="stk"><thead><tr><th>Party</th><th>Can</th><th>Cannot</th></tr></thead>
          <tbody>{P.map(([a, b, c]) => <tr key={a}><td data-l="Party"><b>{a}</b></td><td data-l="Can">{b}</td><td data-l="Cannot">{c}</td></tr>)}</tbody></table></div>
        <p className="mute" style={{ marginTop: 10 }}>Every owner-only function: <a className="l" href={`${GH}/blob/main/docs/PERMISSIONS.md`}>PERMISSIONS.md</a>. The contracts are not audited and hold no funds.</p>

        <h2 className="h2">Projects can run their own quest</h2>
        <p className="mute" style={{ marginTop: 6 }}><a className="l" href="/create">zerobots.network/create</a> builds the <code>createCampaign</code> and <code>addTask</code> transactions for a project&apos;s quest (for example &quot;make a real tx to our contract&quot;). The project sends them from its own wallet, by Binance AI Pro or a connected wallet. Only the owner and wallets the owner allowed with <code>setCreator</code> can create; others get a prefilled &quot;Request creator access&quot; issue on GitHub. No contract change was needed.</p>

        <h2 className="h2" id="new">What&apos;s new since 7 Dec</h2>
        <p className="mute" style={{ marginTop: 6 }}>Everything below is live now. Full history: <a className="l" href={`${GH}/commits/main`}>commits on GitHub</a></p>
        {NEW.map(([day, items]) => <div key={day} style={{ marginTop: 12 }}><h3>{day}</h3>
          <ol className="jt-line">{items.map(([t, u]) => <li key={t}><a className="l" href={u} {...(u.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{t}</a></li>)}</ol></div>)}

        <h2 className="h2">Links</h2>
        <div className="links">
          <a className="btn sm" href="/demo">Watch the 1-minute demo</a>
          <a className="btn sm ghost" href="/app?demo=1">Live demo</a>
          <a className="btn sm ghost" href={GH}>Source code (MIT)</a>
          <a className="btn sm ghost" href={`${GH}/blob/main/docs/PERMISSIONS.md`}>Permissions</a>
          <a className="btn sm ghost" href="/agents">For agents</a>
          <a className="btn sm ghost" href="/skill.md">Raw skill.md (for AI agents)</a>
          <a className="btn sm ghost" href={`${GH}/actions`}>Smoke test status</a>
        </div>
      </main>
      <Footer />
    </>
  );
}
