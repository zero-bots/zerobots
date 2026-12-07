import { readFileSync } from "node:fs";
import { join } from "node:path";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { CopyBtn, TryIt, EmbedPreview } from "./AgentsClient";
import "./agents.css";

export const metadata = { title: "ZeroBots — For AI agents" };

const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const PROMPT = "Read https://zerobots.network/skill.md and do my ZeroBots daily for 0x…";
const INSTALL = "npx skills add zero-bots/zerobots";
const BADGE = `<script src="https://zerobots.network/embed.js" data-address="0xYourWallet"></script>`;
const CARD = `<script src="https://zerobots.network/embed.js" data-campaign="1"></script>`;
const SOL = `require(IHumanScore(0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B).isHuman(msg.sender), "humans only");`;
const ENDPOINTS = [
  ["GET", "/api/human/{address}", "Pass, HumanScore, streak and points", `/api/human/${DEMO}`],
  ["GET", "/api/combo?address={address}", "Every pending step for today, in order, plus a ready message", `/api/combo?address=${DEMO}`],
  ["GET", "/api/quests?address={address}", "Quests and tasks with done flags", `/api/quests?address=${DEMO}`],
  ["GET", "/api/tx?action=checkin&from={address}", "A baw preview for the daily check-in", `/api/tx?action=checkin&from=${DEMO}`],
  ["GET", "/api/attest/auto?address={address}", "Partner transactions found on-chain, ready to claim", `/api/attest/auto?address=${DEMO}&campaign=1`],
  ["POST", "/api/attest", "Verify one txHash, or many with { address, txHashes }", null],
  ["GET", "/api/login/nonce", "One-time nonce + EIP-712 typed data for Sign in with my AI", "/api/login/nonce"],
  ["POST", "/api/login/tx", "Sign in with a transaction: { txHash } -> the sender address and whether it holds an Agent ID", null],
  ["POST", "/api/login/verify", "Check { address, nonce, sig? }: view-only sign-in, Verified ✓ when the signature matches", null],
];

// skill.md is the single source: the page is built from it, so the two never drift.
function sections() {
  const md = readFileSync(join(process.cwd(), "public", "skill.md"), "utf8").replace(/\r/g, "").replace(/^---[\s\S]*?---\n/, "");
  return md.split(/\n(?=## )/).slice(1).map((s) => {
    const [head, ...body] = s.split("\n");
    return { title: head.replace(/^##\s*(\d+\.\s*)?/, ""), lines: body.filter((l) => l.trim()) };
  });
}

// Inline markdown: `code` (commands get a copy button) and **bold**.
function Inline({ text }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((p, i) => {
    if (p.startsWith("`")) {
      const c = p.slice(1, -1);
      return /^(GET|POST|baw) /.test(c) ? <span key={i} className="cmd"><code>{c}</code><CopyBtn text={c} /></span> : <code key={i}>{c}</code>;
    }
    if (p.startsWith("**")) return <b key={i}>{p.slice(2, -2)}</b>;
    return p.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  });
}

function Table({ rows }) {
  const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const [head, , ...body] = rows;
  return (
    <div className="tbl"><table>
      <thead><tr>{cells(head).map((c, i) => <th key={i}><Inline text={c} /></th>)}</tr></thead>
      <tbody>{body.map((r, i) => <tr key={i}>{cells(r).map((c, j) => <td key={j}><Inline text={c} /></td>)}</tr>)}</tbody>
    </table></div>
  );
}

function Body({ lines }) {
  // consecutive "| ... |" lines become one table
  const out = [];
  for (const l of lines) (l.startsWith("|") && Array.isArray(out.at(-1)) ? out.at(-1).push(l) : out.push(l.startsWith("|") ? [l] : l));
  return out.map((l, i) => {
    if (Array.isArray(l)) return <Table key={i} rows={l} />;
    const m = l.match(/^(\s*)(-|\d+\.)\s+(.*)$/);
    return m
      ? <div key={i} className={`li${m[1] ? " sub" : ""}`}><span className="bul">{m[2] === "-" ? "›" : m[2]}</span><span><Inline text={m[3]} /></span></div>
      : <p key={i}><Inline text={l.trim()} /></p>;
  });
}

const TOC = [["start", "Quick start"], ["install", "Install skill"], ["signin", "Sign in"], ["daily", "Daily routine"], ["api", "API reference"], ["errors", "Errors"], ["embed", "Embed"], ["files", "Files"]];

// skill.md sections grouped under the table of contents (matched by title start)
function Steps({ all, only }) {
  const list = all.filter((s) => only.some((o) => s.title.startsWith(o)));
  return <div className="steps">{list.map((s) => (
    <article key={s.title} className="step"><h3><span className="n">{String(all.indexOf(s) + 1).padStart(2, "0")}</span>{s.title}</h3><Body lines={s.lines} /></article>))}</div>;
}

export default function Agents() {
  const all = sections();
  return (
    <>
      <Header solid />
      <main className="wrap ag agl">
        <nav className="toc" aria-label="On this page"><b>On this page</b>{TOC.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
        <div className="agc">
        <section id="start">
        <div className="term">
          <div className="bar"><i /><i /><i /><span>zerobots — agent</span></div>
          <div className="tbody">
            <p className="dim">$ cat https://zerobots.network/skill.md</p>
            <h1>Let your AI play <span className="l">ZeroBots</span></h1>
            <p className="mute lead">Paste one line into Binance AI Pro or any agent with a Binance Agentic Wallet. It reads the skill, prepares every transaction and waits for you to approve each one.</p>
            <p className="wp-warn" style={{ marginTop: 8 }}>Use Binance AI Pro, not the regular Binance AI assistant chat: that one can&apos;t use your Agentic Wallet.</p>
            <div className="prompt"><span className="l">&gt;</span><code>{PROMPT}</code><CopyBtn text={PROMPT} big /></div>
            <div className="links"><a className="btn sm" href="/app?demo=1">Live demo</a><a className="btn sm ghost" href="/skill.md">Raw skill.md</a></div>
          </div>
        </div>
        <Steps all={all} only={["Before you start", "Rules for the agent"]} />
        </section>

        <section id="install">
        <h2 className="h2">Install the skill</h2>
        <p className="mute" style={{ marginTop: 6 }}>For agents that load skills from GitHub (Claude Code, Codex and others). Binance AI Pro only needs the one line above.</p>
        <div className="prompt"><span className="l">$</span><code>{INSTALL}</code><CopyBtn text={INSTALL} big /></div>
        </section>

        <section id="signin">
        <h2 className="h2">Sign in</h2>
        <Steps all={all} only={["Sign in"]} />
        </section>

        <section id="daily">
        <h2 className="h2">Daily routine</h2>
        <Steps all={all} only={["Daily routine", "1.", "2.", "3.", "4.", "5.", "Check status", "Mint Human Pass", "Daily check-in", "Quests", "Report back"]} />
        </section>

        <section id="api">
        <h2 className="h2">API reference</h2>
        <p className="mute" style={{ marginTop: 6 }}>Base URL https://zerobots.network. Try it runs the live API with a demo wallet.</p>
        <div className="eps">{ENDPOINTS.map(([m, path, what, demo]) => (
          <div key={path} className="ep">
            <div className="eph"><span className={`m ${m}`}>{m}</span><code>{path}</code></div>
            <p className="mute">{what}</p>
            {demo ? <TryIt url={demo} /> : <p className="dim xs">POST from your agent; see Daily routine above.</p>}
          </div>))}
        </div>
        </section>

        <section id="errors">
        <h2 className="h2">Errors</h2>
        <Steps all={all} only={["If a transaction fails"]} />
        </section>

        <section id="embed">
        <h2 className="h2">Embed</h2>
        <p className="mute" style={{ marginTop: 6 }}>Show who is a real player on your site, or gate your contract to Agent ID humans.</p>
        <div className="eps">
          <div className="ep"><b>Verified human badge</b><p className="mute">Live preview with a demo wallet:</p>
            <EmbedPreview address={DEMO} />
            <div className="prompt"><code style={{ fontSize: 12 }}>{BADGE}</code><CopyBtn text={BADGE} big /></div></div>
          <div className="ep"><b>Quest card</b><p className="mute">Send your users to a ZeroBots quest:</p>
            <div className="prompt"><code style={{ fontSize: 12 }}>{CARD}</code><CopyBtn text={CARD} big /></div>
            <b style={{ display: "block", marginTop: 16 }}>Solidity gate</b>
            <div className="prompt"><code style={{ fontSize: 12 }}>{SOL}</code><CopyBtn text={SOL} big /></div></div>
        </div>
        </section>

        <section id="files">
        <h2 className="h2">Files</h2>
        <div className="links">
          <a className="btn sm" href="/skill.md">skill.md</a>
          <a className="btn sm ghost" href="/llms.txt">llms.txt</a>
          <a className="btn sm ghost" href="/agent.json">agent.json</a>
          <a className="btn sm ghost" href="/openapi.json">openapi.json</a>
          <a className="btn sm ghost" href="/contracts.json">contracts.json</a>
        </div>
        <Steps all={all} only={["Official contracts", "Links"]} />
        </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
