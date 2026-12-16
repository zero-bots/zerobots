import { readFileSync } from "node:fs";
import { join } from "node:path";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { CopyBtn, EmbedPreview, ApiTable, TocNav } from "./AgentsClient";
import "./agents.css";

export const metadata = { title: "For AI agents · ZeroBots" };

const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const PROMPT = "Read https://zerobots.network/skill.md and do my ZeroBots daily for 0x…";
const INSTALL = "npx skills add zero-bots/zerobots";
const BADGE = `<script src="https://zerobots.network/embed.js" data-address="0xYourWallet"></script>`;
const CARD = `<script src="https://zerobots.network/embed.js" data-campaign="1"></script>`;
const GATE = `<div id="vip" hidden>Only for real humans</div>
<script src="https://zerobots.network/embed.js"
  data-gate="vip" data-min-score="30"></script>`;
const KIT = `import { isHuman } from "https://zerobots.network/kit/zerobots.mjs";
if (await isHuman(address, { minScore: 30 })) showReward();`;
const SOLKIT = `import {OnlyHuman} from "./OnlyHuman.sol"; // contracts/kit in the ZeroBots repo
contract Faucet is OnlyHuman(0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B) {
  function drip() external onlyHuman { /* … */ }
  function vip() external minScore(50) { /* … */ }
}`;
const SOL = `require(IHumanScore(0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B).isHuman(msg.sender), "humans only");`;
const ENDPOINTS = [
  ["GET", "/api/human/{address}", "Pass, HumanScore, streak and points", `/api/human/${DEMO}`],
  ["GET", "/api/combo?address={address}", "Every pending step for today, in order, plus a ready message", `/api/combo?address=${DEMO}`],
  ["GET", "/api/quests?address={address}", "Quests and tasks with done flags", `/api/quests?address=${DEMO}`],
  ["GET", "/api/tx?action=checkin&from={address}", "A baw preview for the daily check-in", `/api/tx?action=checkin&from=${DEMO}`],
  ["GET", "/api/attest/auto?address={address}", "Ecosystem transactions found on-chain, ready to claim", `/api/attest/auto?address=${DEMO}&campaign=1`],
  ["POST", "/api/attest", "Verify one txHash, or many with { address, txHashes }", null],
  ["GET", "/api/login/nonce", "Signed 30-minute code + EIP-712 typed data for Sign in with my AI", "/api/login/nonce"],
  ["POST", "/api/login/tx", "Sign in with a transaction: { txHash } -> the sender address and whether it holds an Agent ID", null],
  ["POST", "/api/draft", "Campaign draft from an AI: returns a prefilled /create preview link; nothing is created", null],
  ["GET", "/api/status", "Health: RPC, contracts, counters (503 when something fails)", "/api/status"],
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
    <div className="tbl" tabIndex={0} role="region" aria-label="Table"><table className="stk">
      <thead><tr>{cells(head).map((c, i) => <th key={i}><Inline text={c} /></th>)}</tr></thead>
      <tbody>{body.map((r, i) => <tr key={i}>{cells(r).map((c, j) => <td key={j} data-l={(cells(head)[j] || "").replace(/[`*]/g, "")}><Inline text={c} /></td>)}</tr>)}</tbody>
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

// Reading order: three groups, numbered blocks 01 -> 09 in one column.
const GROUPS = [
  ["Get started", [["start", "Quick start"], ["install", "Install skill"], ["signin", "Sign in"]]],
  ["Play", [["daily", "Daily routine"], ["rules", "Rules for the agent"]]],
  ["Reference", [["api", "API reference"], ["errors", "Errors"], ["embed", "Embed"], ["files", "Files"]]],
];
const NUM = Object.fromEntries(GROUPS.flatMap(([, l]) => l).map(([id], i) => [id, String(i + 1).padStart(2, "0")]));
const TITLE = Object.fromEntries(GROUPS.flatMap(([, l]) => l));

// skill.md sections as sub-parts of one block, separated by dividers (no nested cards)
function Subs({ all, only, heads = true }) {
  const list = all.filter((s) => only.some((o) => s.title.startsWith(o)));
  return list.map((s) => <div key={s.title} className="part">{heads && <h3>{s.title}</h3>}<Body lines={s.lines} /></div>);
}
function Block({ id, intro, children }) {
  return (
    <section id={id} className="blk">
      <h2><span className="n">{NUM[id]}</span>{TITLE[id]}</h2>
      {intro && <p className="intro">{intro}</p>}
      {children}
    </section>);
}
function Code({ text, prompt = "$" }) {
  return <div className="codeb"><div className="cbar"><span>{prompt === ">" ? "prompt" : "shell"}</span><CopyBtn text={text} /></div><pre dir="ltr"><code><span className="l">{prompt}</span> {text}</code></pre></div>;
}
const FILES = [["skill.md", "/skill.md", "The skill your agent reads"], ["llms.txt", "/llms.txt", "Short index for LLMs"], ["agent.json", "/agent.json", "Agent manifest"], ["openapi.json", "/openapi.json", "OpenAPI 3 spec"], ["contracts.json", "/contracts.json", "Official contract list"], ["daily-hub.json", "/daily-hub.json", "Ecosystem app checks"]];
const FileIc = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg>;

export default function Agents() {
  const all = sections();
  return (
    <>
      <Header solid />
      <main className="wrap ag agl">
        <TocNav groups={GROUPS} />
        <div className="agc">
          <div className="gh">Get started</div>
          <section id="start" className="blk top">
            <div className="term">
              <div className="bar"><i /><i /><i /><span>zerobots — agent</span></div>
              <div className="tbody">
                <p className="dim">$ cat https://zerobots.network/skill.md</p>
                <h1>Let your AI play <span className="l">ZeroBots</span></h1>
                <p className="mute lead">Paste one line into Binance AI Pro or any agent with a Binance Agentic Wallet. It reads the skill, prepares every transaction and waits for you to approve each one.</p>
                <Code text={PROMPT} prompt=">" />
                <div className="callout" role="note"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 9v4M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></svg><p>Use Binance AI Pro, not the regular Binance AI assistant chat: that one can&apos;t use your Agentic Wallet.</p></div>
                <div className="links"><a className="btn sm" href="/app?demo=1">Live demo</a><a className="btn sm ghost" href="/skill.md">Raw skill.md</a></div>
              </div>
            </div>
            <div className="subs"><Subs all={all} only={["Before you start"]} /></div>
          </section>

          <Block id="install" intro="For agents that load skills from GitHub (Claude Code, Codex and others). Binance AI Pro only needs the one line above.">
            <Code text={INSTALL} />
          </Block>

          <Block id="signin" intro="View-only sign-in from the agent: no keys, no session that can act.">
            <Subs all={all} only={["Sign in"]} heads={false} />
          </Block>

          <div className="gh">Play</div>
          <Block id="daily" intro="What the agent does when you say “Do my ZeroBots daily for 0x…”.">
            <Subs all={all} only={["Daily routine", "1.", "2.", "3.", "4.", "5.", "Check status", "Mint Human Pass", "Daily check-in", "Quests", "Report back"]} />
          </Block>

          <Block id="rules" intro="Hard rules the skill gives every agent.">
            <Subs all={all} only={["Rules for the agent"]} heads={false} />
          </Block>

          <div className="gh">Reference</div>
          <Block id="api" intro="Base URL https://zerobots.network. Try it runs the live API with a demo wallet.">
            <ApiTable rows={ENDPOINTS} />
          </Block>

          <Block id="errors" intro="If a transaction fails, the agent reads the reason and does this.">
            <Subs all={all} only={["If a transaction fails"]} heads={false} />
          </Block>

          <Block id="embed" intro="Show who is a real player on your site, or gate your contract to Agent ID humans.">
            <div className="part"><h3>Verified human badge</h3><p className="mute">Live preview with a demo wallet:</p><EmbedPreview address={DEMO} /><Code text={BADGE} prompt="<" /></div>
            <div className="part"><h3>&quot;Verified by ZeroBots&quot; gate</h3><p className="mute">Hides the block until the visitor&apos;s wallet shows it is a ZeroBots human (Agent ID + Human Pass, optional minimum HumanScore). Read-only: the wallet is only asked for its address, nothing is signed. Listen for the <code>zerobots:verified</code> event to react in your own code. It is a page gate for UX only: enforce real limits on-chain with the Solidity gate below or on your server with <code>/api/human</code>.</p><Code text={GATE} prompt="<" /></div>
            <div className="part"><h3>Quest card</h3><p className="mute">Send your users to a ZeroBots quest:</p><Code text={CARD} prompt="<" /></div>
            <div className="part"><h3>Solidity gate</h3><Code text={SOL} prompt="#" /></div>
            <div className="part"><h3>onlyHuman kit (Solidity)</h3><p className="mute">Copy <a className="l" href="https://github.com/zero-bots/zerobots/blob/main/contracts/kit/OnlyHuman.sol">OnlyHuman.sol</a> (MIT) into your project: an <code>onlyHuman</code> modifier and <code>minScore(n)</code>, with tests. ZeroBots deploys nothing for you.</p><Code text={SOLKIT} prompt="#" /></div>
            <div className="part"><h3>JS kit</h3><p className="mute">One file, no dependencies, read-only. Good for showing or hiding things; check on-chain for anything that matters.</p><Code text={KIT} prompt="#" /></div>
          </Block>

          <Block id="files" intro="Machine-readable files, the official contracts and links.">
            <div className="files">{FILES.map(([n, h, w]) => <a key={n} href={h} className="file"><FileIc /><span><b dir="ltr">{n}</b><small className="dim">{w}</small></span></a>)}</div>
            <Subs all={all} only={["Official contracts", "Links"]} />
          </Block>
        </div>
      </main>
      <Footer />
    </>
  );
}
