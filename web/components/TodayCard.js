"use client";
import Term from "./Term";

// Home (owner 2026-12-22, "stage" layout): one big line that changes with the day, the week, ONE lime button that is always
// the next step, and three tiles. next = { label, onClick } or null when the day is done.
export const Chev = () => <svg className="td-ch" width="8" height="14" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg>;
const Tile = ({ img, title, sub, done, onClick, cls = "" }) => {
  const T = onClick ? "button" : "div";
  return (
    <T className={`t3 in ${cls}`} {...(onClick && { type: "button", onClick })}>
      <img src={`/3d/${img}.webp`} alt="" width="72" height="72" />
      <span className="t3-t"><b>{title}</b><small>{sub}</small></span>
      <span className={`td-ck${done ? " on" : ""}`} aria-hidden="true">{done ? "✓" : ""}</span>
    </T>);
};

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
  const c = me.checkIn;
  const head = !me.hasPass ? "Get your free Human Pass" : !next ? "All done for today" : c.checkedInToday ? "Keep going" : c.currentStreak ? "Keep your streak going" : "Start your streak today";
  return (<>
    <section className="bh in" aria-labelledby="td-h">
      <div className="bh-d">{c.currentStreak ? <><span data-no-i18n>{c.currentStreak}</span> <span>day streak</span></> : "Today"}</div>
      <h2 id="td-h">{head}</h2>
      {me.hasPass ? week : <p className="bh-p"><span>Free, soulbound, one per Agent ID. It unlocks check-ins and quests.</span><Term k="pass" icon /></p>}
      <div className="td-go">
        {hub.topUp && <p className="hub-warn xs" role="alert"><span>Not enough BNB for gas. Top up about</span> <b data-no-i18n>{hub.topUp} BNB</b></p>}
        {next && <button type="button" className="btn td-next" disabled={busy} onClick={next.onClick}>{busy ? "Checking BNB Chain…" : next.label}</button>}
        {step === "combo" && steps?.length > 0 && <p className="dim xs c">Copy once, paste in Binance AI Pro, approve each step. Ecosystem tasks we find are added too.</p>}
        {step === "batch" && <p className="dim xs c">Paste it in a new chat in Binance AI Pro.</p>}
        {next && <p className="dim xs c">{cost}</p>}
        {step === "combo" && !c.checkedInToday && <button type="button" className="linkb" onClick={onWallet}>Check in with my own wallet instead</button>}
        {steps?.length === 0 && c.checkedInToday && <button type="button" className="linkb" disabled={busy} onClick={onLook}>Did an ecosystem app today? Look for it</button>}
      </div>
    </section>
    <div className="t3s">
      <Tile img="flame" title="Daily check-in" done={c.checkedInToday} sub={c.checkedInToday ? <><span>Next one opens in</span> <span data-no-i18n>{resetIn}</span></> : "Keeps your streak going"} />
      <Tile img="medal" title="Quests" done={me.hasPass && !claims && !openQuests} onClick={onQuests} sub={claims ? <><span data-no-i18n>{claims}</span> <span>ready to claim</span></> : openQuests ? <><span data-no-i18n>{openQuests}</span> <span>open now</span></> : "All live quests done"} />
      <Tile img="coin" cls="td-hub" title="Daily Hub" done={hub.checked && !hub.left} onClick={hub.open} sub={hub.checked ? <><span data-no-i18n>{hub.done}/{hub.total}</span> <span>done today</span>{hub.gas && <span className="t3-g" data-no-i18n>~{hub.gas} BNB</span>}</> : "Every daily check-in, one message"} />
    </div>
  </>);
}
