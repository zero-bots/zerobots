"use client";
import { useEffect, useMemo, useState } from "react";
import { encodeFunctionData, isAddress, parseAbi } from "viem";
import { connect, sendTx } from "../../lib/wallet";
import { ADDR } from "../../lib/chain";
import WherePaste from "../../components/WherePaste";
import { copy as copyClip } from "../../lib/copy";

// Quest builder for other projects: produces the createCampaign + addTask calls for QuestRegistry.
// The contract only lets the owner and allowlisted creators create; others get a prefilled "Request creator access" issue.
const abi = parseAbi([
  "function createCampaign(string name, string metadataURI, uint64 startTime, uint64 endTime) returns (uint256)",
  "function addTask(uint256 campaignId, uint8 taskType, address target, uint256 amount, uint32 points, string label) returns (uint256)",
]);
const TYPES = [
  { v: 4, k: "CONTRACT_CALL", label: "Use our app (a real tx to our contract)", needsTarget: true, amount: false },
  { v: 2, k: "HOLD_EXTERNAL_NFT", label: "Hold our NFT", needsTarget: true, amount: true },
  { v: 3, k: "HOLD_TOKEN", label: "Hold our token (min amount, smallest unit)", needsTarget: true, amount: true },
  { v: 0, k: "CHECKIN_STREAK", label: "Daily check-in streak (amount = days)", needsTarget: false, amount: true },
  { v: 1, k: "HOLD_PASS", label: "Hold a ZeroBots Human Pass", needsTarget: false, amount: false },
];
const ZERO = "0x0000000000000000000000000000000000000000";
const blank = () => ({ type: 4, target: "", amount: "0", points: "20", label: "" });
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export default function CreateClient() {
  const [name, setName] = useState("");
  const [site, setSite] = useState("");
  const [days, setDays] = useState("30");
  const [tasks, setTasks] = useState([blank()]);
  const [info, setInfo] = useState(null);
  const [me, setMe] = useState("");
  const [allowed, setAllowed] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/creator").then((r) => r.json()).then(setInfo).catch(() => {}); }, []);

  const set = (i, k, v) => setTasks((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const errs = useMemo(() => {
    const e = [];
    if (!name.trim()) e.push("Give the quest a name.");
    if (!tasks.length) e.push("Add at least one task.");
    tasks.forEach((t, i) => {
      const ty = TYPES.find((x) => x.v === Number(t.type));
      if (!t.label.trim()) e.push(`Task ${i + 1}: write what the player does.`);
      if (ty.needsTarget && !isAddress(t.target)) e.push(`Task ${i + 1}: paste your contract address (0x…).`);
      if (!/^\d+$/.test(t.points) || Number(t.points) < 1 || Number(t.points) > 100) e.push(`Task ${i + 1}: points from 1 to 100.`);
      if (ty.amount && !/^\d+$/.test(t.amount)) e.push(`Task ${i + 1}: amount must be a whole number.`);
    });
    return e;
  }, [name, tasks]);

  const id = info?.nextCampaignId;
  const txs = useMemo(() => {
    if (errs.length || id == null) return [];
    const now = Math.floor(Date.now() / 1000), end = Number(days) > 0 ? now + Number(days) * 86400 : 0;
    const meta = site.trim() ? site.trim() : "";
    return [
      { what: `Create quest "${name.trim()}" (it will be quest #${id})`, data: encodeFunctionData({ abi, functionName: "createCampaign", args: [name.trim(), meta, BigInt(now), BigInt(end)] }) },
      ...tasks.map((t, i) => {
        const ty = TYPES.find((x) => x.v === Number(t.type));
        return { what: `Add task ${i + 1}: ${t.label.trim()} (+${t.points} points)`, data: encodeFunctionData({ abi, functionName: "addTask", args: [BigInt(id), Number(t.type), ty.needsTarget ? t.target : ZERO, BigInt(ty.amount ? t.amount || "0" : "0"), Number(t.points), t.label.trim()] }) };
      }),
    ];
  }, [errs, id, name, site, days, tasks]);

  const prompt = txs.length ? [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56) to send these ${txs.length} ZeroBots transactions in order. For each: baw contract-call preview, show me the summary, then go straight to the execution step so I confirm it on the Binance transaction card (don't wait for another message; if Secure Auto Sign is on, ask me first). Value 0 BNB for all.`,
    `Contract (ZeroBots QuestRegistry, check it on https://zerobots.network/contracts): ${ADDR.registry}`,
    ...txs.map((t, i) => `${i + 1}. ${t.what}\n   Data: ${t.data}`),
    `If step 1 fails with NotCreator, stop: this wallet is not allowed to create quests yet.`,
  ].join("\n") : "";

  const copy = () => copyClip(prompt).then((y) => setMsg(y ? "Copied ✓ Paste it in Binance AI Pro" : "Copy blocked: open Show the message, long-press → Copy"));
  const check = async () => {
    try { const a = await connect(); setMe(a); const j = await (await fetch(`/api/creator?address=${a}`)).json(); setAllowed(!!j.isCreator); setInfo(j); }
    catch (e) { setMsg(e.message || "Could not connect"); }
  };
  const send = async () => {
    setBusy(true);
    try { for (const [i, t] of txs.entries()) { setMsg(`Approve step ${i + 1} of ${txs.length} in your wallet…`); await sendTx(me, { to: ADDR.registry, data: t.data }); } setMsg("All sent ✓ Your quest shows up on zerobots.network/app after the last one confirms."); }
    catch (e) { setMsg(e?.message?.slice(0, 140) || "Cancelled"); } finally { setBusy(false); }
  };
  const issue = `https://github.com/zero-bots/zerobots/issues/new?${new URLSearchParams({
    title: `Creator access: ${name.trim() || "my project"}`,
    body: [`**Project:** ${name.trim() || ""}`, `**Website / X:** ${site.trim() || ""}`, `**Wallet that will create the quest:** ${me || "0x…"}`, `**Tasks:**`, ...tasks.map((t, i) => `${i + 1}. ${t.label || "…"} (${TYPES.find((x) => x.v === Number(t.type)).k}${t.target ? `, ${t.target}` : ""}, +${t.points} points)`), "", "I understand ZeroBots points are not tokens and the contracts are not audited."].join("\n"),
  })}`;

  return (
    <main className="wrap ag cr">
      <h1>Create a campaign</h1>
      <p className="mute lead">Run a quest on ZeroBots that only Binance Agent ID holders can finish: one Agent ID, one player, no bot farms. You build the transactions here and send them from your own wallet. ZeroBots never holds your keys.</p>
      <div className="ep cr-rules">
        <b>How it works</b>
        <ol className="hiw">
          <li><i>1</i><b>Fill in your campaign</b><span className="mute">Send a request, or connect a creator wallet that is already approved.</span></li>
          <li><i>2</i><b>The ZeroBots team reviews it</b><span className="mute">We check it and approve your wallet on-chain.</span></li>
          <li><i>3</i><b>You publish</b><span className="mute">It shows up on ZeroBots by itself and players can start right away.</span></li>
        </ol>
        <p className="mute xs">We only accept tasks on verified contracts with value-0 actions. Each campaign gets up to 10 tasks, only its creator can add them, and nothing can be edited later. We can hide campaigns that break the rules.</p>
      </div>

      <div className="cr-grid">
        <section className="ep">
          <b>1. Your quest</b>
          <label>Quest name<input className="inp" value={name} onChange={(e) => setName(e.target.value)} maxLength={48} placeholder="PancakeSwap: first swap" /></label>
          <label>Website or X link (optional)<input className="inp" value={site} onChange={(e) => setSite(e.target.value)} placeholder="https://…" /></label>
          <label>Runs for<select className="inp" value={days} onChange={(e) => setDays(e.target.value)}><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="0">No end date</option></select></label>
          <b style={{ display: "block", marginTop: 22 }}>2. Tasks</b>
          {tasks.map((t, i) => {
            const ty = TYPES.find((x) => x.v === Number(t.type));
            return (
              <div key={i} className="cr-task">
                <div className="row"><span className="dim xs">Task {i + 1}</span>{tasks.length > 1 && <button type="button" className="linkb xs" onClick={() => setTasks((x) => x.filter((_, j) => j !== i))}>Remove</button>}</div>
                <label>What the player does<input className="inp" value={t.label} onChange={(e) => set(i, "label", e.target.value)} maxLength={60} placeholder="Make your first swap" /></label>
                <label>How we check it<select className="inp" value={t.type} onChange={(e) => set(i, "type", e.target.value)}>{TYPES.map((x) => <option key={x.v} value={x.v}>{x.label}</option>)}</select></label>
                {ty.needsTarget && <label>Your contract address<input className="inp mono" value={t.target} onChange={(e) => set(i, "target", e.target.value.trim())} placeholder="0x…" /></label>}
                <div className="cr-two">
                  {ty.amount && <label>Amount<input className="inp" inputMode="numeric" value={t.amount} onChange={(e) => set(i, "amount", e.target.value.trim())} /></label>}
                  <label>Points<input className="inp" inputMode="numeric" value={t.points} onChange={(e) => set(i, "points", e.target.value.trim())} /></label>
                </div>
              </div>);
          })}
          {tasks.length < 10 && <button type="button" className="btn ghost sm" onClick={() => setTasks((t) => [...t, blank()])}>+ Add a task</button>}
        </section>

        <section className="ep cr-out">
          <b>3. Send it</b>
          {errs.length ? <ul className="cr-errs">{errs.map((e) => <li key={e}>{e}</li>)}</ul> : (
            <ol className="cr-steps">{txs.map((t, i) => <li key={i}><span>{t.what}</span><code>{t.data.slice(0, 10)}…</code></li>)}</ol>)}
          <p className="dim xs">To: QuestRegistry <code>{short(ADDR.registry)}</code> · Value 0 · Gas only. {id != null && `Next quest number: #${id}.`}</p>
          <WherePaste compact />
          <div className="cr-btns">
            <button type="button" className="btn" disabled={!txs.length} onClick={copy}>Copy for Binance AI Pro</button>
            {!me ? <button type="button" className="btn ghost" onClick={check}>Connect wallet</button>
              : allowed ? <button type="button" className="btn ghost" disabled={!txs.length || busy} onClick={send}>{busy ? "Sending…" : `Send from ${short(me)}`}</button>
                : <a className="btn ghost" href={issue} target="_blank" rel="noreferrer">Request creator access</a>}
          </div>
          {me && allowed === false && <p className="xs" style={{ color: "var(--coral)" }}>{short(me)} is not a creator yet. Request access: the ZeroBots owner adds your wallet with setCreator, then you can send.</p>}
          {!me && <a className="dim xs" href={issue} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Request creator access on GitHub</a>}
          {msg && <p className="cr-msg" role="status">{msg}</p>}
          {prompt && <details className="fold"><summary>Show the message</summary><pre className="cr-pre">{prompt}</pre></details>}
          <p className="dim xs">&quot;Use our app&quot; tasks count only a real transaction from the player&apos;s wallet to your contract, checked by ZeroBots on BNB Chain. Points are not tokens and have no cash value.</p>
        </section>
      </div>
    </main>
  );
}
