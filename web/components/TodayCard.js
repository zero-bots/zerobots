"use client";
import Term from "./Term";

// Home (owner 2026-12-22, "Today first"): one card with the streak, a short checklist and ONE lime button that is always the next step.
// next = { label, onClick, disabled } or null when the day is done.
const Tick = ({ done }) => <span className={`td-ck${done ? " on" : ""}`} aria-hidden="true">{done ? "✓" : ""}</span>;
export const Chev = () => <svg className="td-ch" width="8" height="14" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg>;

// The next step for today, in order: pass, check-in with a connected wallet, the rest of a started Daily Hub batch, ZeroBots steps, Daily Hub.
export function nextStep({ hasPass, checkedIn, isMe, steps, hub }) {
  if (!hasPass) return "mint";
  if (isMe && !checkedIn) return "checkin";
  if (hub.batch) return "batch";
  if (!steps) return "combo"; // still reading: the combo screen looks for the steps itself
  if (steps.length === 1 && !checkedIn) return "checkin";
  if (steps.length) return "combo";
  if (!checkedIn) return "checkin";
  return hub.left ? "hub" : "done";
}

export default function TodayCard({ me, week, steps, claims, openQuests, hub, step, next, resetIn, cost, onQuests, onWallet, onLook, busy }) {
  const c = me.checkIn, hubDone = hub.checked && !hub.left;
  return (
    <section className="card in td" aria-labelledby="td-h">
      <div className="row td-hd"><h2 id="td-h">Today</h2><span className="td-st">{c.currentStreak ? `${c.currentStreak}-day streak` : "Start your streak"}</span></div>
      {me.hasPass && week}
      <ul className="td-l">
        {!me.hasPass && <li className="td-r"><Tick /><span className="td-t"><b>Get your Human Pass<Term k="pass" icon /></b><small>Free, soulbound, one per Agent ID. It unlocks check-ins and quests.</small></span></li>}
        <li className="td-r"><Tick done={c.checkedInToday} /><span className="td-t"><b>Daily check-in</b><small>{c.checkedInToday ? <><span>Next one opens in</span> <span data-no-i18n>{resetIn}</span></> : "Keeps your streak going"}</small></span></li>
        <li><button type="button" className="td-r" onClick={onQuests}><Tick done={me.hasPass && !claims && !openQuests} /><span className="td-t"><b>Quests</b><small>{claims ? <><span data-no-i18n>{claims}</span> <span>ready to claim</span></> : openQuests ? <><span data-no-i18n>{openQuests}</span> <span>open now</span></> : "All live quests done"}</small></span><Chev /></button></li>
        <li><button type="button" className="td-r td-hub" onClick={hub.open}><Tick done={hubDone} /><span className="td-t"><b>Daily Hub</b><small>{hub.checked ? <><b data-no-i18n>{hub.done}/{hub.total}</b> <span>done today</span>{hub.gas && <> · <span data-no-i18n>~{hub.gas} BNB</span></>}</> : "Every daily check-in, one message"}</small></span><Chev /></button></li>
      </ul>
      <div className="td-go">
        {hub.topUp && <p className="hub-warn xs" role="alert"><span>Not enough BNB for gas. Top up about</span> <b data-no-i18n>{hub.topUp} BNB</b></p>}
        {next ? <button type="button" className="btn td-next" disabled={busy} onClick={next.onClick}>{busy ? "Checking BNB Chain…" : next.label}</button>
          : <p className="td-done"><b>All done for today <span className="l">✓</span></b></p>}
        {step === "combo" && steps?.length > 0 && <p className="dim xs c">Copy once, paste in Binance AI Pro, approve each step. Ecosystem tasks we find are added too.</p>}
        {step === "batch" && <p className="dim xs c">Paste it in a new chat in Binance AI Pro.</p>}
        {next && <p className="dim xs c">{cost}</p>}
        {step === "combo" && !c.checkedInToday && <button type="button" className="linkb" onClick={onWallet}>Check in with my own wallet instead</button>}
        {steps?.length === 0 && c.checkedInToday && <button type="button" className="linkb" disabled={busy} onClick={onLook}>Did an ecosystem app today? Look for it</button>}
      </div>
    </section>);
}
