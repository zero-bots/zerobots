"use client";
// /c/[id] body: tabs (Play · Leaderboard · Proof of real users · For the project), the player's own task states; right column: reward, proof and share cards.
// The player is the wallet saved on this device by the app (zb.addr); nothing is signed here: "Copy for my AI" copies the same
// checked message the app uses, then the page polls the chain until the task shows as done.
import { useEffect, useRef, useState } from "react";
import { aiPrompt } from "../lib/wallet";
import { copy } from "../lib/copy";
import { AiErrorLink } from "./Helper";
import Term from "./Term";

const SOC = { x: "M4 4l16 16M20 4L4 20", tg: "M21 4L3 11l6 2 2 6 3-4 5 4 2-15zM9 13l8-6", discord: "M7 7c3-1 7-1 10 0l2 9c-2 2-4 2-5 2l-1-2M10 16l-1 2c-1 0-3 0-5-2l2-9M9 12h.01M15 12h.01",
  repost: "M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4", like: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  youtube: "M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z", link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  quiz: "M7 3h7l5 5v13H7zM14 3v5h5", check: "M5 12l5 5 9-10", lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3" };
export const SIc = ({ k, s = 16 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={SOC[k] || SOC.link} /></svg>;
const TABS = [["play", "Play", "Play"], ["board", "Leaderboard", "Board"], ["proof", "Proof of real users", "Proof"], ["project", "For the project", "Project"]]; // [key, label, short label for phones]

export default function CampaignBody({ c, board, proof, project, share }) {
  const [tab, setTab] = useState("play");
  const [addr, setAddr] = useState(null); // null = not read yet, "" = signed out
  const [q, setQ] = useState(null); // this wallet's view of the campaign from /api/quests
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [tgOk, setTgOk] = useState(false);
  const [chk, setChk] = useState(null); // {id, st: "checking" | "failed", why}: the task waiting for its transaction
  const poll = useRef(null);

  const load = (a) => fetch(`/api/quests?address=${a}&campaign=${c.id}`).then((r) => r.json()).then((j) => { const x = j.quests?.[0]; if (x) setQ(x); return x; }).catch(() => null);
  useEffect(() => {
    const a = localStorage.getItem("zb.addr") || "";
    setAddr(a);
    if (a) load(a);
    const h = location.hash.slice(1); if (TABS.some(([k]) => k === h)) setTab(h);
    // back from the bot: ?tg=<signed result> marks the Telegram task as checked on this device
    const t = new URLSearchParams(location.search).get("tg");
    if (t) fetch(`/api/tgcheck?campaign=${c.id}&tg=${encodeURIComponent(t)}`).then((r) => r.json()).then((j) => {
      if (j.ok) { localStorage.setItem(`zb.tg.${c.id}.${j.wallet}`, "1"); setTgOk(!a || a.toLowerCase() === j.wallet); setNote("Telegram group checked by the bot ✓"); }
      history.replaceState(null, "", location.pathname + location.hash);
    }).catch(() => {});
    else if (a && localStorage.getItem(`zb.tg.${c.id}.${a.toLowerCase()}`)) setTgOk(true);
    return () => clearInterval(poll.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (k) => { setTab(k); history.replaceState(null, "", `#${k}`); };

  const tasks = c.tasks.map((t) => ({ ...t, ...(q?.tasks?.[t.id] || {}) }));
  const doneN = tasks.filter((t) => t.done).length, ptsDone = tasks.filter((t) => t.done).reduce((s, t) => s + t.points, 0), ptsAll = tasks.reduce((s, t) => s + t.points, 0);
  const next = c.ended ? null : addr ? tasks.find((t) => !t.done) : tasks[0];
  const left = tasks.length - doneN, allDone = q && left === 0, claimed = !!q?.badgeClaimed;

  // Copy the checked message for Binance AI Pro, then watch the chain for the change.
  async function doTask(action, extra, before, id) {
    setBusy(action); setNote(""); setChk(null);
    try {
      const r = await fetch(`/api/tx?${new URLSearchParams({ action, campaignId: c.id, from: addr, ...extra })}`);
      const tx = await r.json();
      if (!r.ok || tx.eligible === false) { const why = tx.detail || tx.error || "Not possible right now."; if (id != null) setChk({ id, st: "failed", why }); else setNote(why); return; }
      const ok = await copy(aiPrompt(tx));
      setNote(ok ? "Copied ✓ Paste it in Binance AI Pro and say yes. This page checks the chain by itself." : "Copy blocked by this browser: open the task in the app instead.");
      clearInterval(poll.current); let n = 0;
      if (ok && id != null) setChk({ id, st: "checking" });
      poll.current = setInterval(async () => {
        const x = await load(addr); n++;
        if (x && before(x)) { clearInterval(poll.current); setChk(null); setNote("Done ✓ Confirmed on BNB Chain."); }
        else if (n > 75) { clearInterval(poll.current); if (id != null) setChk({ id, st: "failed", why: "No transaction found in 10 minutes. Check that you approved the preview in Binance AI Pro, then try again." }); }
      }, 8000);
    } catch { setNote("Network trouble. Try again."); } finally { setBusy(""); }
  }
  const runTask = (t) => doTask("task", { taskId: t.id }, (x) => x.tasks?.[t.id]?.done, t.id);
  const claim = () => doTask("claim", {}, (x) => x.badgeClaimed);
  const goNext = () => { const el = document.getElementById(`ct-${next?.id}`); el?.scrollIntoView({ behavior: "smooth", block: "center" }); };

  const tgStart = async (b) => {
    window.open(b.url, "_blank", "noopener");
    if (!addr) return;
    const j = await fetch(`/api/tgcheck?campaign=${c.id}&address=${addr}`).then((r) => r.json()).catch(() => ({}));
    if (j.start) setNote(<>Joined? <a className="l" href={j.start} target="_blank" rel="noopener noreferrer">Check with @zero_bots_bot ↗</a></>);
  };

  const Steps = () => <ol className="ct-mini"><li><i>1</i>Copy</li><li><i>2</i>Paste in Binance AI Pro</li><li><i>3</i>Say yes</li></ol>;
  // One card per task: number (or ✓ / lock), title, points + detail, a status chip on the right, the action below.
  const taskRow = (t) => {
    const st = t.done ? "done" : t === next ? "next" : "later", ck = !t.done && chk?.id === t.id ? chk : null;
    const chip = t.done ? ["ok", "Done"] : ck?.st === "checking" ? ["chk", "Checking"] : ck?.st === "failed" ? ["bad", "Not done yet"] : st === "next" ? ["todo", "To do"] : ["lock", c.ended ? "Ended" : "Locked"];
    return (
      <li key={t.id} id={`ct-${t.id}`} className={`ct ${st}`}>
        <span className="ct-i">{t.done ? <SIc k="check" s={16} /> : st === "later" ? <SIc k="lock" s={18} /> : <b data-no-i18n>{t.id + 1}</b>}</span>
        <div className="ct-b">
          <div className="ct-h"><b data-no-i18n>{t.label}</b><span className={`ct-chip ${chip[0]}`} role={ck ? "status" : undefined}>{chip[0] === "chk" && <i aria-hidden="true" />}{chip[1]}</span></div>
          <span className="ct-d"><span className="ct-p" data-no-i18n>+{t.points} pts</span> · {t.what}</span>
          {t.done ? <span className="ct-note ok">Confirmed on BNB Chain</span>
            : ck?.st === "checking" ? <span className="ct-note">Checking BNB Chain every 8 s…</span>
            : ck?.st === "failed" ? <span className="ct-note bad">{ck.why}</span>
            : st === "later" && !c.ended ? <span className="ct-note">Unlocks after task <span data-no-i18n>{next ? next.id + 1 : t.id}</span>{addr && t.detail && t.detail !== "Done ✓" ? <> · {t.detail}</> : null}</span> : null}
          {st === "next" && <div className="ct-do">
            {!addr ? <><p className="ct-note">Sign in with your Agent ID wallet to start. It takes about a minute.</p><div className="ct-btns"><a className="btn ct-signin" href={`/app?quest=${c.id}`}>Sign in to start</a></div></>
              : t.needsProof ? <><p className="ct-note">Make the transaction in {project.name}, then finish it in the app: it finds your transaction by itself.</p>
                <div className="ct-btns">{project.website && <a className="btn ghost" href={project.website} target="_blank" rel="noopener noreferrer">Open {project.name} ↗</a>}<a className="btn" href={`/app?quest=${c.id}`}>Finish in the app</a></div></>
              : t.eligible === false && t.reason !== "AlreadyCompleted" ? <><p className="ct-note">{t.detail}</p><div className="ct-btns">{t.reason === "NotHuman" ? <a className="btn" href="/app">Get my Human Pass</a>
                : t.type === "CHECKIN_STREAK" ? <a className="btn ghost" href="/app">Check in today in the app</a> : null}</div></>
              : <><Steps /><div className="ct-btns">{project.website && <a className="btn ghost" href={project.website} target="_blank" rel="noopener noreferrer">Open {project.name} ↗</a>}
                <button type="button" className="btn" disabled={!!busy} onClick={() => runTask(t)}>{busy ? "Copying…" : "Copy for my AI"}</button></div></>}
          </div>}
        </div>
      </li>);
  };

  const cap = c.cap || 0, got = Math.min(c.badges, cap || c.badges);
  const reward = (
    <div className="cc cb-reward">
      <div className="cb-rt"><img src="/3d/medal.webp" alt="" width="64" height="64" />
        <div><b>{claimed ? "Badge collected ✓" : "Campaign badge"}</b><span className="ct-note">Soulbound · BNB Chain<Term k="soulbound" icon /></span></div></div>
      {cap > 0 && <><span className="cp-bar cb-cap" aria-hidden="true"><span style={{ width: `${(got / cap) * 100}%` }} /></span>
        <span className="ct-note"><span data-no-i18n>{got}/{cap}</span> claimed</span></>}
      {!claimed && <>
        <button type="button" className={`btn cb-claim${allDone ? "" : " off"}`} disabled={!addr || !allDone || !!busy} onClick={claim}>Claim badge</button>
        {!allDone && <span className="ct-note cb-hint">{c.ended ? (addr ? "This campaign has ended." : <>Finished every task? <a className="l" href={`/app?quest=${c.id}`}>Sign in to claim</a></>) : addr ? `Finish ${left} task${left === 1 ? "" : "s"} to claim` : `Sign in and finish ${tasks.length} task${tasks.length === 1 ? "" : "s"} to claim`}</span>}</>}
    </div>);

  return (
    <div className="cpb">
      <div className="cp-tabs" role="tablist" aria-label="Campaign">{TABS.map(([k, l, sh]) => (
        <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`pn-${k}`} aria-label={l} onClick={() => pick(k)}><span className="tl">{l}</span><span className="ts" aria-hidden="true">{sh}</span></button>))}</div>
      <div className="cpb-m">
        <section role="tabpanel" id="pn-play" aria-labelledby="tab-play" hidden={tab !== "play"}>
          <div className="cc ct-prog">
            <div className="ct-top"><h2><span data-no-i18n>{addr ? doneN : 0} of {tasks.length}</span> done</h2><span className="ct-pts" data-no-i18n>{addr ? ptsDone : 0}/{ptsAll} pts</span></div>
            <span className="cp-bar ct-bar" aria-hidden="true"><span style={{ width: `${addr && tasks.length ? (doneN / tasks.length) * 100 : 0}%` }} /></span>
            <p className="ct-note">{c.ended ? "This campaign has ended. Points and badges already earned stay. " : addr ? null : "Sign in to save your progress. "}{c.rules}</p>
          </div>
          <ol className="ct-list">{tasks.map(taskRow)}</ol>
          {note && <p className="cr-msg" role="status">{note}</p>}
          {addr && (note || chk) && <p className="ct-err"><AiErrorLink /></p>}
          {c.bonus.length > 0 && <div className="cc ct-bon">
            <div className="ct-top"><h3>Bonus tasks</h3><span className="cr-tag amb">Optional · 0 points</span></div>
            <ul>{c.bonus.map((b) => (
              <li key={b.url}><span className="ct-i amb"><SIc k={b.kind} s={15} /></span><span className="ct-bl"><b data-no-i18n>{b.label}</b>{b.kind === "tg" && <span className="dim xs">{tgOk ? "Verified by bot ✓" : "Checked by bot"}</span>}</span>
                {b.kind === "tg" ? <button type="button" className="btn ghost sm" onClick={() => tgStart(b)}>{tgOk ? "Open ↗" : "Join & check"}</button>
                  : <a className="btn ghost sm" href={b.url} target="_blank" rel="noopener noreferrer nofollow">Open ↗</a>}</li>))}
            </ul>
            <p className="ct-note">Not verified on-chain and never counted toward points, the badge or HumanScore.</p>
          </div>}
        </section>
        <section role="tabpanel" id="pn-board" aria-labelledby="tab-board" hidden={tab !== "board"}>{board}</section>
        <section role="tabpanel" id="pn-proof" aria-labelledby="tab-proof" hidden={tab !== "proof"}>{proof}</section>
        <section role="tabpanel" id="pn-project" aria-labelledby="tab-project" hidden={tab !== "project"}>{project.tools}</section>
      </div>
      <aside className="cpb-a">
        {reward}
        <button type="button" className="cc cb-proof" onClick={() => pick("proof")}>
          <span className="ct-note">Proof of real users</span>
          <span className="cb-pn"><b data-no-i18n>{c.players}</b> {c.players === 1 ? "real player" : "real players"} · <b className="bad" data-no-i18n>{c.blocked}</b> bots blocked</span>
          <span className="l cb-more">See the proof →</span>
        </button>
        {share && <div className="cc cb-share"><b>Share this campaign</b><span className="ct-note">Every real player you bring counts on the board.</span><div className="cb-sb">{share}</div></div>}
      </aside>
      {next && !claimed && (tab === "play" || !addr) && <div className="ct-sticky">
        {addr ? <button type="button" className="btn" onClick={goNext}>Do next task: <span data-no-i18n>{next.label}</span></button> : <a className="btn" href={`/app?quest=${c.id}`}>Sign in to start</a>}
      </div>}
    </div>
  );
}
