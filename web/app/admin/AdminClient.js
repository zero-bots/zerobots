"use client";
import { useEffect, useRef, useState } from "react";
import { stringToHex } from "viem";
import { connect, getProvider, short, walletList } from "../../lib/wallet";

// Owner admin: sign in with a wallet, set or remove an end date, end now, reopen. Every rule is enforced in /api/admin.
const VN = 7 * 3600; // the owner works in Vietnam time (UTC+7, no summer time)
const local = (t) => new Date((t + VN) * 1000).toISOString().slice(0, 16);
const show = (t) => new Date((t + VN) * 1000).toLocaleString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const post = async (body) => { const r = await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || "Could not finish. Try again."), { status: r.status }); return j; };

function Editor({ c, busy, err, onSave, onEnd }) {
  const [v, setV] = useState(c.end ? local(c.end) : "");
  return (
    <form className="ad-ed" onSubmit={(e) => { e.preventDefault(); onSave(Date.parse(`${v}:00Z`) / 1000 - VN); }}>
      <h2 data-no-i18n>{c.name}</h2>
      <label>Ends on (Vietnam time)<input className="inp" type="datetime-local" required value={v} onChange={(e) => setV(e.target.value)} /></label>
      <button className="btn" disabled={busy || !v}>Save end date</button>
      <button type="button" className="btn ghost" disabled={busy || !c.end} onClick={() => onSave(0)}>Remove end date</button>
      {err && <p className="ad-err" role="alert">{err}</p>}
      <hr />
      <p className="mute">Ending a campaign stops new ecosystem proofs. Players keep their points and badges, and you can reopen it.</p>
      <button type="button" className="btn ghost ad-red" disabled={busy} onClick={onEnd}>End now</button>
    </form>);
}

export default function AdminClient() {
  const [s, setS] = useState(null); // null = loading, { address, owner, campaigns }
  const [tab, setTab] = useState("live"), [sel, setSel] = useState(null), [ask, setAsk] = useState(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [msg, setMsg] = useState("");
  const [wallets, setWallets] = useState(null);
  const sheet = useRef(null), dlg = useRef(null);
  const load = () => fetch("/api/admin").then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setS(j); }).catch((e) => { setErr(e.message || "Could not load."); setS({ address: null }); });
  useEffect(() => { load(); }, []);
  useEffect(() => { ask ? dlg.current?.showModal() : dlg.current?.close(); }, [ask]);

  const run = async (fn) => { setBusy(true); setErr(""); setMsg(""); try { await fn(); } catch (e) { if (e.status === 401 && s?.address) setS({ address: null }); setErr(e.message?.slice(0, 160) || "Cancelled"); } finally { setBusy(false); } };
  const signIn = (rdns) => run(async () => {
    setWallets(null);
    const address = await connect(rdns);
    const r = await fetch(`/api/admin?address=${address}`), j = await r.json();
    if (!r.ok) throw new Error(j.error);
    const signature = await getProvider().request({ method: "personal_sign", params: [stringToHex(j.message), address] });
    await post({ action: "login", address, nonce: j.nonce, signature });
    await load();
  });
  const start = () => { const l = walletList(); l.length > 1 ? setWallets(l) : signIn(); };
  const change = (c, end, done) => run(async () => { const j = await post({ action: "end", id: c.id, end }); setS((o) => ({ ...o, campaigns: j.campaigns })); setSel(null); setAsk(null); sheet.current?.close(); setMsg(done); });

  if (!s) return <main className="ad-in" aria-busy="true"><p className="mute">Loading…</p></main>;
  if (!s.address) return (
    <main className="ad-in">
      <img src="/3d/robot.webp" alt="" width="110" height="110" />
      <h1>ZeroBots admin</h1>
      <p className="mute">Connect the owner wallet or a wallet the owner added. You sign a free message, no transaction.</p>
      {wallets ? <div className="ad-w">{wallets.map((w) => <button key={w.rdns} className="btn ghost" onClick={() => signIn(w.rdns)}><img src={w.icon} alt="" width="22" height="22" />{w.name}</button>)}</div>
        : <button className="btn" disabled={busy} onClick={start}>{busy ? "Check your wallet…" : "Connect wallet"}</button>}
      {err && <p className="ad-err" role="alert">{err}</p>}
      <p className="xs"><a className="l" href="/admin/requests">Campaign requests</a></p>
    </main>);

  const live = s.campaigns.filter((c) => !c.ended), ended = s.campaigns.filter((c) => c.ended), list = tab === "live" ? live : ended;
  const cur = live.find((c) => c.id === sel) || live[0];
  const now = Date.now() / 1000;
  const pick = (c) => { setErr(""); setSel(c.id); if (matchMedia("(max-width:1099px)").matches) sheet.current?.showModal(); };
  const editor = cur && <Editor key={`${cur.id}-${cur.end}`} c={cur} busy={busy} err={ask ? "" : err} onSave={(end) => change(cur, end, end ? "End date saved" : "End date removed")} onEnd={() => { setErr(""); setAsk(cur); }} />;
  return (
    <div className="ad">
      <nav className="ad-col" aria-label="Admin">
        <b className="ad-lg"><img src="/3d/robot.webp" alt="" width="30" height="30" />ZeroBots admin</b>
        <a className="on" href="/admin" aria-current="page">Campaigns<span>{s.campaigns.length}</span></a>
        <a href="/admin/requests">Requests</a>
        <a className="ad-sp" href="/">Open website</a>
        <div className="ad-ac"><b title={s.address}>{short(s.address)}</b><span className="dim xs">{s.owner ? "Owner wallet" : "Admin wallet"}</span><button onClick={() => run(async () => setS(await post({ action: "logout" })))}>Sign out</button></div>
      </nav>
      <main>
        <div className="ad-top"><h1>Campaigns</h1><a className="btn" href="/create">New campaign</a></div>
        <div className="ad-g">
          <div>
            <div className="ad-seg" role="group" aria-label="Show">{[["live", "Live", live], ["ended", "Ended", ended]].map(([k, l, x]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l} <span>{x.length}</span></button>)}</div>
            <p className="ad-msg" role="status">{msg}</p>
            {!ask && !sel && err && <p className="ad-err" role="alert">{err}</p>}
            <ul className="ad-l">
              {list.map((c) => (
                <li key={c.id} className={tab === "live" && c.id === cur?.id ? "on" : ""}>
                  <img src={c.logo} alt="" width="44" height="44" />
                  <div className="ad-t"><b data-no-i18n>{c.name}</b><small>{c.tasks} {c.tasks === 1 ? "task" : "tasks"}, {c.end ? `${c.ended ? "ended" : "ends"} ${show(c.end)}` : "no end date"}{c.hidden ? ", hidden" : ""}</small></div>
                  <div className="ad-act">{c.ended
                    ? <button className="btn ghost sm" disabled={busy || (c.onchainEnd > 0 && c.onchainEnd <= now)} onClick={() => change(c, 0, "Campaign reopened")}>Reopen</button>
                    : <><button className="btn ghost sm" aria-label={`Set end date for ${c.name}`} onClick={() => pick(c)}>Set end date</button><button className="btn ghost sm ad-red" aria-label={`End ${c.name} now`} disabled={busy} onClick={() => { setErr(""); setAsk(c); }}>End now</button></>}</div>
                </li>))}
              {!list.length && <li><p className="mute">{tab === "live" ? "No live campaigns. Create one, or reopen an ended one." : "No ended campaigns."}</p></li>}
            </ul>
            <p className="mute xs ad-n">End dates and End now are saved on this website, not in the contract. Creating a campaign is one transaction, plus one per task.</p>
          </div>
          {tab === "live" && cur && <aside className="ad-side">{editor}</aside>}
        </div>
      </main>
      <dialog ref={sheet} className="ad-sheet" aria-label="Set end date" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}><div>{editor}<button className="btn ghost ad-x" onClick={() => sheet.current.close()}>Close</button></div></dialog>
      <dialog ref={dlg} className="ad-dlg" aria-labelledby="ad-q" onClose={() => setAsk(null)}>
        {ask && <><h2 id="ad-q">End “<span data-no-i18n>{ask.name}</span>” now?</h2>
          <p className="mute">It moves to Ended for everyone. Points and badges stay. You can reopen it later.</p>
          {err && <p className="ad-err" role="alert">{err}</p>}
          <div className="ad-act"><button className="btn ghost" autoFocus onClick={() => setAsk(null)}>Cancel</button><button className="btn ghost ad-red" disabled={busy} onClick={() => change(ask, "now", "Campaign ended")}>End campaign</button></div></>}
      </dialog>
    </div>);
}
