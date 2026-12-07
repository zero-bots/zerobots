import hub from "../public/daily-hub.json";

// "New on BNB Chain": Agent ID-gated apps we added, each labelled only from chain / verified-source facts. Neutral, no endorsement.
// shortcut: a curated list (public/daily-hub.json, with the date added), not an automatic scan; upgrade when an indexer of new Agent ID apps exists.
const yes = (v, good) => <span className={`nt-v ${v === good ? "ok" : "warn"}`}>{v ? "yes" : "no"}</span>;

export default function NewToday() {
  const list = [...hub.partners].sort((a, b) => (b.addedAt || "").localeCompare(a.addedAt || ""));
  return (
    <div className="card in nt">
      <span className="kick">New on BNB Chain</span>
      <b className="ct">Agent ID apps, checked on-chain</b>
      <ul className="nt-l">
        {list.map((p) => (
          <li key={p.id}>
            <div className="row"><b>{p.name}</b><span className="dim xs">added {p.addedAt}</span></div>
            <div className="dim xs">{p.what}</div>
            <div className="nt-t">
              <span>Source verified {yes(p.labels.sourceVerified, true)}</span>
              <span>Pausable {yes(p.labels.pausable, false)}</span>
              <span>Upgradeable {yes(p.labels.upgradeable, false)}</span>
              <span>Owner can mint {yes(p.labels.ownerCanMint, false)}</span>
              <span>Blacklist {yes(p.labels.blacklist, false)}</span>
              <span>Asks unlimited approval {yes(p.labels.asksUnlimitedApproval, false)}</span>
            </div>
            <div className="xs"><a className="l" href={`https://bscscan.com/address/${p.contract}#code`} target="_blank" rel="noopener noreferrer">BscScan ↗</a>{p.site && <> · <a className="l" href={p.site} target="_blank" rel="noopener noreferrer">Site ↗</a></>}</div>
          </li>))}
      </ul>
      <p className="dim xs">Labels come only from each contract&apos;s verified source and on-chain reads (<a className="l" href="/daily-hub.json" target="_blank">details</a>). Not an endorsement, not financial advice, and not audited by us. Do your own checks.</p>
    </div>);
}
