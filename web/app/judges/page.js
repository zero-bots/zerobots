import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { ADDR } from "../../lib/chain";
import { getStats } from "../../lib/stats";

export const revalidate = 60;
export const metadata = { title: "ZeroBots — For judges" };

const C = [
  ["HumanPass", ADDR.pass, "Soulbound pass. mint() only if the wallet holds a Binance Agent ID; others are blocked and counted."],
  ["CheckIn", ADDR.checkIn, "Daily on-chain check-in, re-checks Agent ID every time."],
  ["QuestRegistry", ADDR.registry, "Quests. CONTRACT_CALL tasks need an attestation that the wallet really sent the tx (Proof-of-Action)."],
  ["Badges", ADDR.badges, "Soulbound ERC-1155 badges, minted only by QuestRegistry."],
  ["HumanScore", ADDR.score, "Public isHuman / scoreOf / passes for any dApp. Formula committed on-chain (RULES_HASH)."],
  ["Agent ID (Binance, SPACE ID)", ADDR.agentId, "The gate: balanceOf(wallet) > 0."],
];

export default async function Judges() {
  const s = await getStats();
  return (
    <>
      <Header solid />
      <main className="wrap app">
        <h1 style={{ fontSize: 44 }}>For judges</h1>
        <p className="mute" style={{ marginTop: 10, maxWidth: "40em" }}>
          ZeroBots uses Binance Agent ID as the only way in: one Agent ID, one player. Every action re-checks the Agent ID on-chain,
          quests count only real transactions, and HumanScore lets any BNB Chain app reuse the result.
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
          <a href="/app?demo=1" className="btn">Open live demo (no wallet needed)</a>
          <a href="https://bscscan.com/address/0x2D85b9baCEc167f6799250d5E146070470e8C831#code" target="_blank" rel="noreferrer" className="btn ghost">Contracts on BscScan</a>
        </div>
        {s && <div className="bento" style={{ gridAutoRows: "auto", marginTop: 30 }}>
          {[["Human Passes", s.passes], ["Check-ins", s.checkIns], ["Bots blocked", s.blocked]].map(([k, v]) => (
            <div key={k} className="bx"><p>{k}</p><div style={{ font: "700 44px 'Space Grotesk'", marginTop: 6 }}>{v}</div></div>))}
        </div>}
        <h2 style={{ fontSize: 28, marginTop: 40 }}>Contracts (BNB Chain mainnet, verified)</h2>
        {C.map(([n, a, d]) => (
          <div key={n} className="task" style={{ alignItems: "flex-start" }}>
            <div style={{ flex: 1, minWidth: 0 }}><b>{n}</b><div className="mute" style={{ fontSize: 14 }}>{d}</div>
              {a && <a className="tx" href={`https://bscscan.com/address/${a}#code`} target="_blank" rel="noreferrer"><b>{a}</b></a>}</div>
          </div>
        ))}
        <h2 style={{ fontSize: 28, marginTop: 40 }}>Owner powers</h2>
        <ul className="mute" style={{ marginTop: 10, lineHeight: 1.8 }}>
          <li>Create quests, hide spam quests, rotate the attestation signer, change the verifier contract.</li>
          <li>Cannot move or burn passes or badges, cannot complete tasks for users, cannot touch user funds.</li>
          <li>No token, no approvals, every user transaction has value 0.</li>
        </ul>
        <h2 style={{ fontSize: 28, marginTop: 40 }}>Agent-native</h2>
        <p className="mute" style={{ marginTop: 10 }}>
          <a href="/agents" style={{ color: "var(--lime)" }}>/agents</a> · <a href="/skill.md" style={{ color: "var(--lime)" }}>/skill.md</a> · <a href="/llms.txt" style={{ color: "var(--lime)" }}>/llms.txt</a> · <a href="/agent.json" style={{ color: "var(--lime)" }}>/agent.json</a> ·
          {" "}every action has “Copy for my AI”, which produces a <code>baw contract-call preview</code> the user approves in the Binance app.
        </p>
        <p className="mute" style={{ marginTop: 10 }}>Source (MIT): <a href="https://github.com/zero-bots/zerobots" style={{ color: "var(--lime)" }}>github.com/zero-bots/zerobots</a></p>
      </main>
      <Footer />
    </>
  );
}
