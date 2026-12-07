"use client";
import { useEffect, useRef, useState } from "react";
import hub from "../public/daily-hub.json";
import { hubMessage } from "../lib/hub";
import { copy, selectText } from "../lib/copy";

const OFF = "zb.hub.off";
const ICO = { linga: "LI", aura: "AU", agenttrail: "AT", dailyfest: "DF", konoha: "KO", agentfaucet: "AF", deepshard: "DS" };

// Daily Hub: ZeroBots' own steps for today + gas-only daily check-ins on other Agent ID apps, in one message.
// Off-chain convenience: nothing is sent from here, every step is previewed and confirmed one by one in the Binance app.
export default function DailyHub({ steps = [], say }) {
  const [off, setOff] = useState([]);
  const [copied, setCopied] = useState(false);
  const fold = useRef(null);
  useEffect(() => { try { setOff(JSON.parse(localStorage.getItem(OFF) || "[]")); } catch {} }, []);
  const toggle = (id) => setOff((o) => { const n = o.includes(id) ? o.filter((x) => x !== id) : [...o, id]; try { localStorage.setItem(OFF, JSON.stringify(n)); } catch {} return n; });
  const on = hub.partners.filter((p) => !off.includes(p.id));
  const message = hubMessage(steps, on);
  const n = steps.length + on.length;
  const doCopy = async () => {
    if (!n) return;
    if (await copy(message)) { setCopied(true); setTimeout(() => setCopied(false), 2500); say?.("Copied ✓ Now paste it in Binance AI Pro."); return; }
    if (fold.current) { fold.current.open = true; selectText(fold.current.querySelector(".msg")); }
    say?.("Copy blocked by this browser. Long-press the message → Copy.", true);
  };
  return (
    <div className="card in hub">
      <span className="kick">Daily Hub · saves ~10 min a day</span>
      <b className="ct">Every daily check-in, one message</b>
      <p className="mute s" style={{ marginTop: 4 }}>Your ZeroBots steps plus gas-only daily check-ins on {hub.partners.length} other Agent ID apps. Untick any you don&apos;t use.</p>
      <ul className="hub-l">
        {hub.partners.map((p) => (
          <li key={p.id}>
            <label>
              <input type="checkbox" checked={!off.includes(p.id)} onChange={() => toggle(p.id)} />
              <span className="hub-ic" aria-hidden="true">{ICO[p.id] || p.name.slice(0, 2)}</span>
              <span className="hub-t"><b>{p.name}</b><small className="dim">{p.what} · {p.cadence}</small></span>
            </label>
            <a className="hub-a dim xs" href={p.site || `https://bscscan.com/address/${p.contract}#code`} target="_blank" rel="noopener noreferrer">{p.site ? "Site ↗" : "Code ↗"}</a>
          </li>))}
      </ul>
      <button className="btn" disabled={!n} onClick={doCopy} aria-live="polite">{copied ? "Copied ✓ Paste it in Binance AI Pro" : <><span>Copy for Binance AI Pro</span><span className="hub-n">{n}</span></>}</button>
      <details className="fold" ref={fold}><summary>Show message</summary><div className="msg">{message}</div></details>
      <p className="dim xs" style={{ marginTop: 10 }}>Partner apps are run by other teams, not ZeroBots, and are not endorsed. We read their verified code: value 0, no token approval, not upgradeable (<a className="l" href="/daily-hub.json" target="_blank">our checks</a>). Each step still needs your own confirmation. Their rewards are theirs and may run out.</p>
    </div>);
}
