"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import hub from "../public/daily-hub.json";
import { hubMessage, BATCH, MAX_CHARS } from "../lib/hub";
import { copy, selectText } from "../lib/copy";
import Sheet from "./Sheet";
import { AiErrorLink } from "./Helper";
import Term from "./Term";

const KEY = (addr) => `zb.hub.v2.${(addr || "anon").toLowerCase()}`;
const FOLD = 6, NEW_DAYS = 7;
const ICO = { linga: "LI", aura: "AU", agenttrail: "AT", dailyfest: "DF", konoha: "KO", agentfaucet: "AF", deepshard: "DS" };
const ALL = hub.partners.map((p) => p.id);
const FIRST = hub.partners.filter((p) => p.launch).map((p) => p.id); // ticked on a first visit; later additions start unticked
const ZB_GAS = 200000n; // shortcut: fixed gas per ZeroBots step (check-in/claims are ~60-180k); estimate them too if steps get heavier
const BUF = 13n; // +30% on the estimate, /10
const bnb = (w) => (Number(w) / 1e18).toFixed(5);
// A revert like "already claimed today" / "sudah check-in hari ini" means the app is done for today, not broken.
const DONE = /already|today|hari ini|cooldown|too soon|wait|not yet|come back/i;
const isNew = (p) => !p.launch && p.addedAt && Date.now() - Date.parse(p.addedAt) < NEW_DAYS * 864e5;

// Selection per address: { on: ids ticked, known: ids the user has already seen }.
// First visit: the launch apps ticked. Apps added later start unticked (not in `known`) so nobody gets surprised.
function load(addr) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY(addr)) || "null");
    if (s?.on && s?.known) return { on: s.on.filter((id) => ALL.includes(id)), known: s.known };
    const off = JSON.parse(localStorage.getItem("zb.hub.off") || "[]"); // v1 setting, not per address
    return { on: FIRST.filter((id) => !off.includes(id)), known: ALL };
  } catch { return { on: FIRST, known: ALL }; }
}

// Daily Hub: ZeroBots' own steps for today + gas-only daily check-ins on other Agent ID apps, in one message.
// Off-chain convenience: nothing is sent from here, every step is previewed and confirmed one by one in the Binance app.
export default function DailyHub({ steps = [], say, addr }) {
  const [on, setOn] = useState(null);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const t = document.title; document.title = "Daily Hub · ZeroBots"; return () => { document.title = t; }; }, [open]);
  useEffect(() => { if (new URLSearchParams(location.search).get("hub") === "1") setOpen(true); }, []); // deep link /app?hub=1
  const close = () => {
    setOpen(false);
    const u = new URL(location.href);
    if (u.searchParams.has("hub")) { u.searchParams.delete("hub"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
  };
  const [copied, setCopied] = useState(false);
  const [chk, setChk] = useState(null); // gas pre-check from /api/hub
  const fold = useRef(null);
  const [busy, setBusy] = useState(false);
  const prev = useRef(null);
  const check = useCallback(async () => {
    if (!addr) return;
    setBusy(true);
    try {
      const j = await fetch(`/api/hub?address=${addr}`).then((r) => r.ok ? r.json() : null);
      if (!j?.apps) return;
      const doneNow = hub.partners.filter((p) => DONE.test(j.apps[p.id]?.reason || "")).map((p) => p.name);
      const flipped = prev.current ? doneNow.filter((x) => !prev.current.includes(x)) : [];
      if (flipped.length) say?.(`Done today ✓ ${flipped.join(", ")}`);
      prev.current = doneNow; setChk(j);
    } catch {} finally { setBusy(false); }
  }, [addr, say]);
  // Live: on load, when the user comes back from the Binance app, and every 20 s for 5 min after a copy.
  const [watchTill, setWatchTill] = useState(0);
  useEffect(() => {
    check(); let last = Date.now();
    const again = () => { if (document.visibilityState === "visible" && Date.now() - last > 4000) { last = Date.now(); check(); } };
    addEventListener("focus", again); document.addEventListener("visibilitychange", again);
    return () => { removeEventListener("focus", again); document.removeEventListener("visibilitychange", again); };
  }, [check]);
  useEffect(() => {
    if (!watchTill) return;
    const id = setInterval(() => {
      if (Date.now() > watchTill) return clearInterval(id);
      if (document.visibilityState === "visible") { check(); dispatchEvent(new Event("zb:refresh")); }
    }, 20000);
    return () => clearInterval(id);
  }, [watchTill, check]);
  const refresh = () => { check(); dispatchEvent(new Event("zb:refresh")); };
  const save = (n) => { setOn(n); try { localStorage.setItem(KEY(addr), JSON.stringify({ on: n, known: ALL })); } catch {} };
  useEffect(() => { save(load(addr).on); }, [addr]); // eslint-disable-line react-hooks/exhaustive-deps -- also records `known`
  const sel = on || [];
  const toggle = (id) => save(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const notReady = (p) => { const r = chk?.apps?.[p.id]?.reason; return r && /0x[0-9a-f]{12}/i.test(r) ? "The ecosystem contract refused this call today" : r; };
  const isDone = (p) => DONE.test(notReady(p) || "");
  const doneN = hub.partners.filter(isDone).length;
  const picked = hub.partners.filter((p) => sel.includes(p.id) && !notReady(p));
  let need = 0n, low = false;
  if (chk) {
    const units = ZB_GAS * BigInt(steps.length) + picked.reduce((t, p) => t + BigInt(chk.apps[p.id]?.gas || 120000), 0n);
    need = (units * BigInt(chk.gasPrice) * BUF) / 10n;
    low = need > BigInt(chk.balance);
  }
  // Batches of BATCH apps. sent = apps already copied in this visit; a re-copy after the last batch starts over with
  // only what is still not done on-chain (done apps drop out of `picked` once the status check sees them).
  const [sent, setSent] = useState([]);
  const [round, setRound] = useState(0);
  // Batches already copied today survive a reload or a trip to Binance AI Pro, so the button is "Copy next 5" on return.
  const bKey = `zb.hub.batch.${(addr || "anon").toLowerCase()}.${new Date().toISOString().slice(0, 10)}`;
  const bLoaded = useRef(false);
  useEffect(() => { try { const b = JSON.parse(localStorage.getItem(bKey) || "null"); if (b?.sent?.length) { setSent(b.sent); setRound(b.round || 0); } } catch {} bLoaded.current = true; }, [bKey]);
  useEffect(() => { if (bLoaded.current) try { localStorage.setItem(bKey, JSON.stringify({ sent, round })); } catch {} }, [bKey, sent, round]);
  const zbKey = (s) => `zb:${s.to}:${s.data}`;
  const build = (skip, r) => {
    const queue = [...steps.map((s) => ({ k: zbKey(s), s })), ...picked.map((p) => ({ k: p.id, p }))].filter((x) => !skip.includes(x.k));
    const from = skip.length + 1, total = skip.length + queue.length;
    // up to BATCH steps, fewer if the message would pass the AI chat's input limit
    const msg = (b, part) => hubMessage(b.filter((x) => x.s).map((x) => x.s), b.filter((x) => x.p).map((x) => x.p), addr, part);
    let k = Math.min(BATCH, queue.length), of, part, message;
    for (;;) {
      of = r + Math.ceil(queue.length / Math.max(1, k)); part = of > 1 ? { i: r + 1, of, from, total } : null;
      message = msg(queue.slice(0, k), part);
      if (message.length <= MAX_CHARS || k <= 1) break;
      k--;
    }
    const batch = queue.slice(0, k);
    return { batch, of, part, range: `${from}–${from + batch.length - 1}`, more: queue.length > k, message };
  };
  const { batch, of, part, range, more, message } = build(sent, round);
  const n = steps.length + picked.length;
  // Ready apps first, then not ready, then done today: the first rows on screen are the ones you can tick.
  const rank = (p) => (!chk || !notReady(p) ? 0 : isDone(p) ? 2 : 1);
  const doneApps = chk ? hub.partners.filter(isDone) : [];
  const sorted = [...hub.partners].filter((p) => !doneApps.includes(p)).sort((a, b) => rank(a) - rank(b)); // done today: own group above
  const list = all ? sorted : sorted.slice(0, FOLD);
  const ready = chk ? hub.partners.filter((p) => !notReady(p)).map((p) => p.id) : ALL; // Select all / Clear all act on these rows only
  const readyOn = ready.filter((id) => sel.includes(id)).length;
  const doCopy = async () => {
    if (!n) return;
    const again = !batch.length; // all batches copied: start over with only what is still not done
    const b = again ? build([], 0) : { batch, part, message };
    setWatchTill(Date.now() + 5 * 60000);
    if (await copy(b.message)) {
      setCopied(true); setTimeout(() => setCopied(false), 2500);
      setSent((x) => [...(again ? [] : x), ...b.batch.map((y) => y.k)]); setRound((r) => (again ? 0 : r) + 1);
      say?.(b.part ? "Copied ✓ Paste it in a new chat in Binance AI Pro." : "Copied ✓ Now paste it in Binance AI Pro.");
      return;
    }
    if (again) { setSent([]); setRound(0); } // show the restarted message to long-press
    if (!fold.current) setOpen(true); // copied from the card: open the sheet so the message can be long-pressed
    if (fold.current) { fold.current.open = true; selectText(fold.current.querySelector(".msg")); }
    say?.("Copy blocked by this browser. Long-press the message → Copy.", true);
  };
  const next = picked.filter((p) => !isDone(p)).slice(0, 5);
  const card = (
    <div className="card in hub hub-mini">
      <div className="hub-mt">
        <span className="hub-ic" aria-hidden="true">ZB</span>
        <div className="hub-mx"><b>Daily Hub<Term k="hub" icon /></b>
          <small className="dim">{chk ? <><b data-no-i18n>{doneN}/{hub.partners.length}</b> <span>done today</span>{n > 0 && <> · <b data-no-i18n>~{bnb(need)} BNB</b> <span data-no-i18n>gas</span></>}</> : <span>Every daily check-in, one message</span>}</small>
        </div>
        {next.length > 0 && <span className="hub-av" aria-hidden="true">{next.map((p) => <i key={p.id} data-no-i18n>{ICO[p.id] || p.name.slice(0, 2).toUpperCase()}</i>)}</span>}
      </div>
      {low && <p className="hub-warn xs" role="alert"><span>Not enough BNB for gas. Top up about</span> <b data-no-i18n>{bnb(need - BigInt(chk.balance))} BNB</b></p>}
      {round > 0 && batch.length > 0 && n > 0
        ? <><button className="btn" onClick={doCopy}>{copied ? "Copied ✓ Paste it in a new chat" : <><span>Copy next</span> <span data-no-i18n>{batch.length} ({range})</span><span className="hub-n" data-no-i18n>{round + 1}/{of}</span></>}</button>
          <p className="dim xs c" style={{ marginTop: 6 }}><span>Paste it in a new chat in Binance AI Pro.</span> <button type="button" className="l" style={{ all: "unset", cursor: "pointer", textDecoration: "underline" }} onClick={() => setOpen(true)}>Open Daily Hub</button></p></>
        : <button className="btn" onClick={() => setOpen(true)}><span>Open Daily Hub</span>{n > 0 && <span className="hub-n hub-rdy"><b data-no-i18n>{n}</b>&nbsp;<span>ready</span></span>}</button>}
    </div>);
  return (<>
    {card}
    {open && <Sheet onClose={close} label="Daily Hub" className="hub hub-sheet">
      <div className="hub-top"><span className="kick">Daily Hub · one message a day</span>
        <button type="button" className={`hub-rf${busy ? " spin" : ""}`} onClick={refresh} aria-label="Refresh status" title="Refresh status"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg></button></div>
      <b className="ct">Every daily check-in, one message</b>
      <p className="mute s" style={{ marginTop: 4 }}>Your ZeroBots steps plus gas-only daily check-ins on other Agent ID apps. Tick the ones you use.</p>

      <div className="hub-g"><span className="hub-gh">ZeroBots</span><span className="dim xs">Always included</span></div>
      <ul className="hub-l">
        <li className="hub-zb">
          <label>
            <input type="checkbox" checked disabled aria-label="ZeroBots steps, always included" />
            <span className="hub-ic" aria-hidden="true">ZB</span>
            <span className="hub-t"><b>Your ZeroBots steps today</b>{steps.some((s) => /verified transaction/.test(s.summary || "")) && <small className="dim">Includes points for ecosystem actions we found. Points are recorded on-chain by a separate ZeroBots transaction you confirm.</small>}<small className="dim">{steps.length ? <><span data-no-i18n>{steps.length}</span> <span>{steps.length === 1 ? "step" : "steps"}</span></> : <span>All done today ✓</span>}</small></span>
          </label>
        </li>
      </ul>

      <div className="hub-g">
        <span className="hub-gh">Ecosystem apps</span>
        <span className="hub-ga">
          {ready.length ? <>
            <button type="button" className="l xs hub-sa" onClick={() => save([...new Set([...sel, ...ready])])} disabled={readyOn === ready.length}>Select all</button>
            <button type="button" className="l xs hub-ca" onClick={() => save(sel.filter((id) => !ready.includes(id)))} disabled={!readyOn}>Clear all</button>
          </> : <span className="dim xs">Nothing to run right now</span>}
        </span>
      </div>
      {doneApps.length > 0 && <details className="hub-dn"><summary><span>Done today ✓</span> <b data-no-i18n>{doneApps.length}</b></summary>
        <p className="dim xs"><span data-no-i18n>{doneApps.map((p) => p.name).join(" · ")}</span> · <a className="l" href={`https://bscscan.com/address/${addr}`} target="_blank" rel="noopener noreferrer">Your transactions ↗</a></p></details>}
      <ul className="hub-l">
        {list.map((p) => (
          <li key={p.id} className={isDone(p) ? "hub-done" : undefined}>
            <label>
              <input type="checkbox" checked={sel.includes(p.id) && !notReady(p)} disabled={!!notReady(p)} onChange={() => toggle(p.id)} />
              <span className="hub-ic" aria-hidden="true">{ICO[p.id] || p.name.slice(0, 2).toUpperCase()}</span>
              <span className="hub-t"><b>{p.name}{isNew(p) && <span className="hub-new">New</span>}</b><small className="dim">{p.what} · {p.cadence}</small>
                {chk && (isDone(p) ? <small className="hub-st hs-ok">Done today ✓</small> : notReady(p) ? <small className="hub-st hs-no"><span>Not ready today</span>: <span data-no-i18n>{notReady(p)}</span></small> : <small className="hub-st hs-rd">Ready</small>)}</span>
            </label>
            <a className="hub-a dim xs" href={p.site || `https://bscscan.com/address/${p.contract}#code`} target="_blank" rel="noopener noreferrer">{p.site ? "Site ↗" : "Code ↗"}</a>
          </li>))}
      </ul>
      {sorted.length > FOLD && <button type="button" className="l xs hub-more" onClick={() => setAll(!all)} aria-expanded={all}>{all ? "Show less" : "Show all"}</button>}

      <p className="hub-c xs" aria-live="polite">
        {chk && <><span>Done today</span> <b data-no-i18n>{doneN}/{hub.partners.length}</b> · </>}<span>Selected</span> <b data-no-i18n>{picked.length}/{hub.partners.length}</b> · <span>Steps in message</span> <b data-no-i18n>{n}</b> · <span>Time saved</span> <b data-no-i18n>~{Math.max(1, n)} min</b>
      </p>
      {chk && n > 0 && <p className="hub-gas xs"><span>Estimated gas</span> <b data-no-i18n>~{bnb(need)} BNB</b> · <span>Your balance</span> <b data-no-i18n>{bnb(chk.balance)} BNB</b></p>}
      {low && <p className="hub-warn s" role="alert"><span>Not enough BNB for gas. Top up about</span> <b data-no-i18n>{bnb(need - BigInt(chk.balance))} BNB</b> <span>to your Agentic Wallet first, or untick some apps.</span></p>}
      {n > BATCH && <p className="hub-c xs"><span>Long list: copied in parts of up to 5 steps. Start a new chat in Binance AI Pro for each batch.</span></p>}
      <button className="btn" disabled={!n} onClick={doCopy}>{copied ? "Copied ✓ Paste it in Binance AI Pro"
        : !n ? <span>{chk && !ready.length ? "All done today ✓" : "Tick the apps to include"}</span>
        : !batch.length ? <span>Copy again (only what is left)</span>
        : round > 0 ? <><span>Copy next</span> <span data-no-i18n>{batch.length} ({range})</span><span className="hub-n" data-no-i18n>{round + 1}/{of}</span></>
        : <><span>Copy for Binance AI Pro</span><span className="hub-n" data-no-i18n>{part ? `1/${of}` : n}</span></>}</button>
      {round > 0 && batch.length > 0 && !more && part && <p className="dim xs c" style={{ marginTop: 6 }}>Last batch</p>}
      {n > 0 && batch.length > 0 && <p className="dim xs c" style={{ marginTop: 6 }}><span data-no-i18n>{message.length.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")}</span> <span>characters</span></p>}
      <details className="fold" ref={fold}><summary>Show message</summary><div className="msg">{message}</div></details>
      <AiErrorLink />
      <p className="dim xs" style={{ marginTop: 8 }}>Binance AI Pro says Insufficient Credits? That's Binance's AI quota, not ZeroBots. Steps already done are saved on-chain; later, copy again and the done ones are skipped.</p>
      <p className="dim xs" style={{ marginTop: 10 }}>Ecosystem apps are run by other teams, not ZeroBots, and are not endorsed. We read their verified code: value 0, no token approval, not upgradeable (<a className="l" href="/daily-hub.json" target="_blank">our checks</a>). Each step still needs your own confirmation. Their rewards are theirs and may run out.</p>
    </Sheet>}
  </>);
}
