import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { status, uptime } from "../../lib/status";
import { code } from "../../lib/contracts";
import "../agents/agents.css";

export const revalidate = 60;
export const metadata = { title: "Status · ZeroBots", description: "Live health of ZeroBots: BNB Chain RPC, the official contracts and the public API." };

const Dot = ({ ok }) => <span className={`st-dot ${ok ? "ok" : "bad"}`} aria-hidden="true" />;

export default async function Status() {
  const [s, u] = await Promise.all([status(), uptime()]);
  const t = (x) => x.slice(0, 16).replace("T", " ");
  const good = u.runs.filter((r) => r.ok).length;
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
        <h2 className="h2">Every page, every 10 minutes</h2>
        <p className="mute" style={{ marginTop: 6 }}>A robot opens every page and API of the live site every 10 minutes (<a className="l" href="https://github.com/zero-bots/zerobots/actions/workflows/uptime.yml">uptime runs on GitHub</a>). Newest first.</p>
        {u.runs.length ? <>
          <p className="st-runs" role="img" aria-label={`${good} of ${u.runs.length} recent checks passed`}>{u.runs.map((r) => <span key={r.at} className={`st-run ${r.ok ? "ok" : "bad"}`} title={`${t(r.at)} UTC · ${r.ok ? "all pages OK" : "something failed"}`} />)}</p>
          <p className="mute xs">Last check <b>{t(u.runs[0].at)} UTC</b>: {u.runs[0].ok ? "all pages OK" : "something failed"} · <span data-no-i18n>{good}/{u.runs.length}</span> recent checks passed</p>
        </> : <p className="dim xs">The first uptime runs will show here within 10 minutes.</p>}
        {u.lastDeploy && <p className="mute xs" style={{ marginTop: 8 }}>Last deploy <b>{t(u.lastDeploy)} UTC</b> · if a deploy breaks something, the previous one is restored in one step (<a className="l" href="https://github.com/zero-bots/zerobots/blob/main/docs/ROLLBACK.md">rollback</a>).</p>}

        <h2 className="h2">Contracts on BNB Chain mainnet</h2>
        <div className="tbl" tabIndex={0} role="region" aria-label="Contracts"><table className="stk">
          <thead><tr><th>Contract</th><th>Address</th><th>Code</th></tr></thead>
          <tbody>{s.contracts.map((c) => <tr key={c.name}><td data-l="Contract"><b>{c.name}</b></td><td data-l="Address"><a className="l" href={code(c.address)} target="_blank" rel="noreferrer"><code>{c.address}</code></a></td><td data-l="Code"><Dot ok={c.ok} /> {c.ok ? "deployed" : "missing"}</td></tr>)}</tbody>
        </table></div>
      </main>
      <Footer />
    </>
  );
}
