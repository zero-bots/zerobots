import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { Avatar } from "../../components/ProfileCard";
import { humansBoard } from "../../lib/humans";
import { rankOf, short } from "../../lib/rank";
import "../agents/agents.css";

export const revalidate = 300; // 5 min: scores match /app closely (UI/UX #1)
export const metadata = {
  title: "ZeroBots — Real Humans Board",
  description: "Every wallet with a ZeroBots Human Pass, ranked by its on-chain HumanScore. Each one passed the Binance Agent ID check. No prizes, no money: just proof.",
};

export default async function Humans() {
  const b = await humansBoard();
  return (
    <>
      <Header solid />
      <main className="wrap ag hb">
        <h1>Real Humans Board</h1>
        <p className="mute lead">Every wallet here holds a Human Pass, so it passed the Binance Agent ID check on BNB Chain. Ranked by HumanScore, read from the chain every hour. No prizes, no money: just proof.</p>
        {b ? <>
          <p className="mute xs" style={{ marginTop: 8 }}>{b.rows.length} humans · updated {b.at.slice(0, 16).replace("T", " ")} UTC · <a className="l" href="/app">Get your Human Pass</a></p>
          <div className="tbl" tabIndex={0} role="region" aria-label="Real Humans Board"><table className="hbt stk">
            <thead><tr><th>#</th><th>Human</th><th>HumanScore</th><th>Rank</th><th>Streak</th></tr></thead>
            <tbody>{b.rows.map((r) => (
              <tr key={r.id}>
                <td><b>{r.rank}</b></td>
                <td><a className="hb-who" href={`/u/${r.address}`}><Avatar address={r.address} size={28} /><code>{short(r.address)}</code>{r.demo ? <span className="dim xs">demo</span> : null}</a></td>
                <td data-l="HumanScore"><b>{r.score}</b></td>
                <td data-l="Rank">{rankOf({ score: r.score, hasPass: true, longest: r.longest }).title}</td>
                <td data-l="Streak">{r.streak} <span className="dim xs">(best {r.longest})</span></td>
              </tr>))}</tbody>
          </table></div>
          <p className="mute xs" style={{ marginTop: 10 }}>Only short wallet addresses are shown. Agent ID names appear only in the app, never on public pages. How the score is counted: <a className="l" href="/judges">HumanScore rules</a>.</p>
        </> : <p className="mute" style={{ marginTop: 16 }}>The board could not be read from BNB Chain right now. Try again in a minute.</p>}
      </main>
      <Footer />
    </>
  );
}
