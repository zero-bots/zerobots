"use client";
import { useState } from "react";
import hub from "../public/daily-hub.json";

// "New on BNB Chain": Agent ID-gated apps we added, each labelled only from chain / verified-source facts. Neutral, no endorsement.
// Each card shows the points to watch at once; all six checks open on tap.
// shortcut: a curated list (public/daily-hub.json, with the date added), not an automatic scan; upgrade when an indexer of new Agent ID apps exists.
const CHECKS = [["sourceVerified", "Source verified", true, "Source not verified"], ["pausable", "Pausable", false], ["upgradeable", "Upgradeable", false], ["ownerCanMint", "Owner can mint", false], ["blacklist", "Blacklist", false], ["asksUnlimitedApproval", "Asks unlimited approval", false]];
const FIRST = 6;

export default function NewToday() {
  const [all, setAll] = useState(false);
  const list = [...hub.partners].sort((a, b) => (b.addedAt || "").localeCompare(a.addedAt || ""));
  return (
    <section className="nt in" aria-labelledby="nt-h">
      <h3 id="nt-h">New on BNB Chain</h3>
      <p className="nt-s">Agent ID apps, checked on-chain</p>
      <ul className="nt-l">
        {(all ? list : list.slice(0, FIRST)).map((p) => {
          const warn = CHECKS.filter(([k, , good]) => p.labels[k] !== good);
          return (
            <li key={p.id}>
              <div className="nt-hd"><b data-no-i18n>{p.name}</b><span className="dim xs">added {p.addedAt}</span></div>
              <p className="nt-w">{p.what}</p>
              <div className="nt-t">{warn.length ? warn.map(([k, t, , bad]) => <span key={k} className="nt-v warn">{bad || t}</span>) : <span className="nt-v good">All 6 checks OK</span>}</div>
              <div className="nt-ft">
                <details className="nt-d"><summary>All checks</summary><dl>{CHECKS.map(([k, t, good]) => <div key={k}><dt>{t}</dt><dd className={p.labels[k] === good ? "good" : "warn"}>{p.labels[k] ? "yes" : "no"}</dd></div>)}</dl></details>
                <div className="nt-a"><a href={`https://bscscan.com/address/${p.contract}#code`} target="_blank" rel="noopener noreferrer">BscScan ↗</a>{p.site && <a href={p.site} target="_blank" rel="noopener noreferrer">Site ↗</a>}</div>
              </div>
            </li>);
        })}
      </ul>
      {list.length > FIRST && <button type="button" className="btn sm ghost nt-m" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : <><span>Show all apps</span><span data-no-i18n>({list.length})</span></>}</button>}
      <p className="dim xs nt-f">Labels come only from each contract&apos;s verified source and on-chain reads (<a className="l" href="/daily-hub.json" target="_blank">details</a>). Not an endorsement, not financial advice, and not audited by us. Do your own checks.</p>
    </section>);
}
