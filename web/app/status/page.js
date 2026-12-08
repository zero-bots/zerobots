import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { status } from "../../lib/status";
import { code } from "../../lib/contracts";
import "../agents/agents.css";

export const revalidate = 60;
export const metadata = { title: "ZeroBots — Status", description: "Live health of ZeroBots: BNB Chain RPC, the official contracts and the public API." };

const Dot = ({ ok }) => <span className={`st-dot ${ok ? "ok" : "bad"}`} aria-hidden="true" />;

export default async function Status() {
  const s = await status();
  return (
    <>
      <Header solid />
      <main className="wrap ag">
        <h1>Status</h1>
        <p className="lead"><Dot ok={s.ok} /> <b>{s.ok ? "All systems working" : "Something is not working"}</b></p>
        <p className="mute xs">Checked {s.at.slice(0, 16).replace("T", " ")} UTC, every minute. Machine-readable: <a className="l" href="/api/status">/api/status</a></p>
        <div className="eps">{s.checks.map((c) => (
          <div key={c.name} className="ep"><b><Dot ok={c.ok} /> {c.name}</b><p className="mute">{c.detail}</p></div>))}
        </div>
        <h2 className="h2">Contracts on BNB Chain mainnet</h2>
        <div className="tbl" tabIndex={0} role="region" aria-label="Contracts"><table>
          <thead><tr><th>Contract</th><th>Address</th><th>Code</th></tr></thead>
          <tbody>{s.contracts.map((c) => <tr key={c.name}><td><b>{c.name}</b></td><td><a className="l" href={code(c.address)} target="_blank" rel="noreferrer"><code>{c.address}</code></a></td><td><Dot ok={c.ok} /> {c.ok ? "deployed" : "missing"}</td></tr>)}</tbody>
        </table></div>
      </main>
      <Footer />
    </>
  );
}
