import { readFileSync } from "node:fs";
import { join } from "node:path";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { CopyBtn, TryIt } from "./AgentsClient";
import "./agents.css";

export const metadata = { title: "ZeroBots — For AI agents" };

const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const PROMPT = "Read https://zerobots.network/skill.md and do my ZeroBots daily for 0x…";
const ENDPOINTS = [
  ["GET", "/api/human/{address}", "Pass, HumanScore, streak and points", `/api/human/${DEMO}`],
  ["GET", "/api/combo?address={address}", "Every pending step for today, in order, plus a ready message", `/api/combo?address=${DEMO}`],
  ["GET", "/api/quests?address={address}", "Quests and tasks with done flags", `/api/quests?address=${DEMO}`],
  ["GET", "/api/tx?action=checkin&from={address}", "A baw preview for the daily check-in", `/api/tx?action=checkin&from=${DEMO}`],
  ["GET", "/api/attest/auto?address={address}", "Partner transactions found on-chain, ready to claim", `/api/attest/auto?address=${DEMO}&campaign=1`],
  ["POST", "/api/attest", "Verify one txHash, or many with { address, txHashes }", null],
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

function Body({ lines }) {
  return lines.map((l, i) => {
    const m = l.match(/^(\s*)(-|\d+\.)\s+(.*)$/);
    return m
      ? <div key={i} className={`li${m[1] ? " sub" : ""}`}><span className="bul">{m[2] === "-" ? "›" : m[2]}</span><span><Inline text={m[3]} /></span></div>
      : <p key={i}><Inline text={l.trim()} /></p>;
  });
}

export default function Agents() {
  return (
    <>
      <Header solid />
      <main className="wrap ag">
        <div className="term">
          <div className="bar"><i /><i /><i /><span>zerobots — agent</span></div>
          <div className="tbody">
            <p className="dim">$ cat https://zerobots.network/skill.md</p>
            <h1>Let your AI play <span className="l">ZeroBots</span></h1>
            <p className="mute lead">Paste one line into Binance AI Pro or any agent with a Binance Agentic Wallet. It reads the skill, prepares every transaction and waits for you to approve each one.</p>
            <div className="prompt"><span className="l">&gt;</span><code>{PROMPT}</code><CopyBtn text={PROMPT} big /></div>
            <div className="links">
              <a className="btn sm" href="/skill.md">skill.md</a>
              <a className="btn sm ghost" href="/llms.txt">llms.txt</a>
              <a className="btn sm ghost" href="/agent.json">agent.json</a>
              <a className="btn sm ghost" href="/app?demo=1">Live demo</a>
            </div>
          </div>
        </div>

        <h2 className="h2">The skill, step by step</h2>
        <div className="steps">{sections().map((s, i) => (
          <article key={i} className="step"><h3><span className="n">{String(i + 1).padStart(2, "0")}</span>{s.title}</h3><Body lines={s.lines} /></article>))}
        </div>

        <h2 className="h2">Endpoints</h2>
        <p className="mute" style={{ marginTop: 6 }}>Base URL https://zerobots.network. Try it runs the live API with a demo wallet.</p>
        <div className="eps">{ENDPOINTS.map(([m, path, what, demo]) => (
          <div key={path} className="ep">
            <div className="eph"><span className={`m ${m}`}>{m}</span><code>{path}</code></div>
            <p className="mute">{what}</p>
            {demo ? <TryIt url={demo} /> : <p className="dim xs">POST from your agent; see Quests above.</p>}
          </div>))}
        </div>
      </main>
      <Footer />
    </>
  );
}
