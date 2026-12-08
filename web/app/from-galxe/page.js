import Header from "../../components/Header";
import Footer from "../../components/Footer";
import "../agents/agents.css";

export const metadata = { title: "Moving quests from Galxe · ZeroBots", description: "Galxe Quest is closing. What carries over to ZeroBots, what does not, and how to start a free quest on BNB Chain." };

// Facts checked 8/12/2026 (Galxe announcement 9/11/2026 and press coverage). Keep the tone factual; no logos.
const DATES = [["9 Nov 2026", "Galxe stopped new campaigns (Quest, ID and Passport are closing)."], ["5 Dec 2026", "Last day to take part in Galxe campaigns."], ["15 Dec 2026", "Galxe reward claims close and the site becomes read-only."]];
const ROWS = [
  ["Price for projects", "Free plan and paid plans", "Free. No ZeroBots fee; players pay only their own gas"],
  ["Who can join", "Any wallet, with optional ID checks", "Only wallets with a Binance Agent ID (one Agent ID, one player)"],
  ["On-chain tasks", "Many task types, verified by Galxe", "Contract call, hold token, hold NFT, check-in streak, Human Pass: checked on-chain"],
  ["Social tasks (follow, join)", "Yes, counted toward rewards", "Optional bonus links only, not verified and worth 0 points"],
  ["Reward", "Points, NFTs, tokens", "A soulbound badge and HumanScore points (no token payouts by ZeroBots)"],
  ["Chains", "Many", "BNB Chain only"],
];
const PICK = [["swap", "First swap"], ["mint", "Mint NFT"], ["hold", "Hold token"], ["streak", "Daily streak"], ["contract", "Use my contract"]];

export default function FromGalxe() {
  return (
    <>
      <Header solid />
      <main className="wrap ag">
        <h1>Moving quests from Galxe</h1>
        <p className="mute lead">Galxe is closing its Quest product to focus on its own chain. If you ran quests there for a BNB Chain project, you can rebuild the on-chain part on ZeroBots for free.</p>

        <h2 className="h2">Dates</h2>
        <div className="tbl" tabIndex={0} role="region" aria-label="Table"><table className="stk"><tbody>{DATES.map(([d, t]) => <tr key={d}><td><b>{d}</b></td><td>{t}</td></tr>)}</tbody></table></div>
        <p className="dim xs" style={{ marginTop: 8 }}>Players: claim any Galxe rewards before 15 December.</p>

        <h2 className="h2">What is the same, what is different</h2>
        <div className="tbl" tabIndex={0} role="region" aria-label="Table"><table className="stk"><thead><tr><th></th><th>Galxe Quest</th><th>ZeroBots</th></tr></thead>
          <tbody>{ROWS.map(([a, b, c]) => <tr key={a}><td><b>{a}</b></td><td data-l="Galxe Quest">{b}</td><td data-l="ZeroBots">{c}</td></tr>)}</tbody></table></div>
        <p className="mute" style={{ marginTop: 10 }}>ZeroBots is smaller and stricter: fewer task types, but every counted task is a real transaction by a wallet that holds an Agent ID, so bot farms cannot fill your quest.</p>

        <h2 className="h2">Start from a template</h2>
        <div className="links">
          {PICK.map(([id, t], i) => <a key={id} className={`btn sm${i ? " ghost" : ""}`} href={`/create?template=${id}`}>{t}</a>)}
        </div>
        <p className="dim xs" style={{ marginTop: 10 }}>New creators are approved by the team before the quest goes live.</p>
      </main>
      <Footer />
    </>);
}
