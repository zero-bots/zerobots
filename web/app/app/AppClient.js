"use client";
import { useCallback, useEffect, useState } from "react";
import { connect, sendTx, aiPrompt, short, getProvider } from "../../lib/wallet";

const api = (p, opt) => fetch(p, opt).then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error || "request failed"); return j; });

function Ring({ value }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg width="124" height="124" viewBox="0 0 124 124">
      <circle cx="62" cy="62" r={r} fill="none" stroke="#1B2029" strokeWidth="12" />
      <circle cx="62" cy="62" r={r} fill="none" stroke="#C6FF3D" strokeWidth="12" strokeLinecap="round" strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 62 62)" style={{ transition: "stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1)" }} />
      <text x="62" y="74" textAnchor="middle" fontFamily="Space Grotesk" fontWeight="700" fontSize="34" fill="#F2F4F7">{value}</text>
    </svg>
  );
}

export default function AppClient() {
  const [account, setAccount] = useState(null);   // connected injected wallet
  const [viewAddr, setViewAddr] = useState("");    // address being viewed (wallet or typed Agentic Wallet)
  const [me, setMe] = useState(null);
  const [quests, setQuests] = useState([]);
  const [sheet, setSheet] = useState(null);        // { tx, title }
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [proofTx, setProofTx] = useState({});

  const say = (msg, err) => { setToast({ msg, err }); setTimeout(() => setToast(null), 4500); };

  const load = useCallback(async (addr) => {
    if (!addr) return;
    try {
      const [h, q] = await Promise.all([api(`/api/human/${addr}`), api(`/api/quests?address=${addr}`)]);
      setMe(h); setQuests(q.quests);
    } catch (e) { say(e.message, true); }
  }, []);

  useEffect(() => { if (viewAddr) load(viewAddr); }, [viewAddr, load]);
  useEffect(() => {
    // Read-only demo for judges: /app?demo=1 or /app?address=0x...
    const p = new URLSearchParams(window.location.search);
    const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
    const q = p.get("address") || (p.get("demo") ? DEMO : "");
    const preset = /^0x[0-9a-fA-F]{40}$/.test(q) ? q : "";
    if (preset) setViewAddr(preset);
    const eth = getProvider();
    if (eth?.request) eth.request({ method: "eth_accounts" }).then((a) => { if (a?.[0]) { setAccount(a[0]); if (!preset) setViewAddr(a[0]); } }).catch(() => {});
  }, []);

  async function onConnect() {
    try { const a = await connect(); setAccount(a); setViewAddr(a); } catch (e) { say(e.message, true); }
  }

  async function open(action, extra = {}, title) {
    try {
      const qs = new URLSearchParams({ action, from: viewAddr, ...extra });
      const tx = await api(`/api/tx?${qs}`);
      setSheet({ tx, title });
    } catch (e) { say(e.message, true); }
  }

  async function attestThenOpen(q, t) {
    const txHash = (proofTx[`${q.id}-${t.id}`] || "").trim();
    if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) return say("Paste the transaction hash (0x… 66 characters) of your action in that app.", true);
    setBusy(true);
    try {
      const r = await api("/api/attest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: viewAddr, campaignId: q.id, taskId: t.id, txHash }) });
      setSheet({ tx: r.next, title: `Claim: ${t.label}` });
    } catch (e) { say(e.message, true); } finally { setBusy(false); }
  }

  async function signInWallet() {
    if (!account || account.toLowerCase() !== viewAddr.toLowerCase()) return say("Connect this wallet first, or use Copy for my AI.", true);
    setBusy(true);
    try {
      await sendTx(account, sheet.tx);
      setSheet(null);
      say("Sent. Updating in a few seconds…");
      setTimeout(() => load(viewAddr), 6000);
    } catch (e) { say(e.shortMessage || e.message || "Cancelled", true); } finally { setBusy(false); }
  }

  async function copyAI() {
    await navigator.clipboard.writeText(aiPrompt(sheet.tx)).catch(() => {});
    say("Copied. Paste it into Binance AI Pro or your agent, then approve in the Binance app.");
  }

  const isMe = account && viewAddr && account.toLowerCase() === viewAddr.toLowerCase();

  return (
    <main className="wrap app">
      {!viewAddr && (
        <div className="grid2">
          <div className="card" id="ai">
            <h2 style={{ fontSize: 28 }}>Play with your AI</h2>
            <p className="mute" style={{ marginTop: 8 }}>Your Agent ID lives in your Binance <b>Agentic Wallet</b>, which has no web browser. Paste its address (Agentic Wallet, Receive) to see your quests. Each step gives you one message to paste into your Agent (Agentic Wallet prompt box or Binance AI Pro), then you approve.</p>
            <p className="dim" style={{ fontSize: 12, marginTop: 8 }}>First time? In the Binance app open Agentic Wallet, Settings, turn on Developer Mode, and keep about 0.001 BNB for gas.</p>
            <form onSubmit={(e) => { e.preventDefault(); const v = e.target.a.value.trim(); if (/^0x[0-9a-fA-F]{40}$/.test(v)) setViewAddr(v); else say("That is not a wallet address (0x…)", true); }} style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <input name="a" placeholder="0x… your Agentic Wallet address" style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 14, border: "1px solid var(--line)", background: "#000", color: "var(--ink)", padding: "0 14px", font: "14px Inter" }} />
              <button className="btn">View</button>
            </form>
            <p className="dim" style={{ fontSize: 12, marginTop: 10 }}>For AI agents: <a href="/skill.md" style={{ color: "var(--lime)" }}>zerobots.network/skill.md</a></p>
          </div>
          <div className="card">
            <h2 style={{ fontSize: 28 }}>Play in your wallet</h2>
            <p className="mute" style={{ marginTop: 8 }}>Open zerobots.network in the Binance Wallet browser and connect. No QR codes, no sign-up. Works with wallets that open websites (e.g. MetaMask). The Agentic Wallet uses the AI option.</p>
            <button className="btn" style={{ marginTop: 18 }} onClick={onConnect}>Connect wallet</button>
          </div>
        </div>
      )}

      {viewAddr && me && (
        <div className="grid2">
          <div className="card">
            <div className="row"><span style={{ width: 8, height: 8, borderRadius: "50%", background: me.hasAgentId ? "var(--lime)" : "var(--coral)" }} /><b>{short(viewAddr)}</b>
              <button className="pill" style={{ marginLeft: "auto", border: 0 }} onClick={() => { setViewAddr(""); setMe(null); }}>Change</button></div>
            <div className="row" style={{ marginTop: 16, gap: 16 }}>
              <Ring value={me.score} />
              <div><b style={{ fontSize: 18 }}>HumanScore</b><div className="dim" style={{ fontSize: 13 }}>{me.points} points</div>
                <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className={`pill ${me.hasAgentId ? "ok" : "bad"}`}>{me.hasAgentId ? "Agent ID ✓" : "No Agent ID"}</span>
                  <span className={`pill ${me.hasPass ? "ok" : ""}`}>{me.hasPass ? "Human Pass ✓" : "No Pass yet"}</span>
                </div></div>
            </div>
            {!me.hasAgentId && <p style={{ marginTop: 14, color: "var(--coral)", fontSize: 14 }}>This wallet has no Binance Agent ID, so it can&apos;t play. Your Agent ID is in your Binance Agentic Wallet: use “Play with your AI” with that address.</p>}
            {me.hasAgentId && !me.hasPass && <button className="btn" style={{ marginTop: 18, width: "100%", justifyContent: "center" }} onClick={() => open("mint", {}, "Mint your Human Pass")}>Mint Human Pass (free)</button>}
            {me.hasPass && (
              <div className="pc" style={{ marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><b>Daily check-in</b><span style={{ color: "var(--lime)", fontWeight: 700 }}>{me.checkIn.currentStreak} day streak</span></div>
                <button className="btn" disabled={me.checkIn.checkedInToday} style={{ marginTop: 12, width: "100%", justifyContent: "center" }} onClick={() => open("checkin", {}, "Daily check-in")}>
                  {me.checkIn.checkedInToday ? "Checked in today ✓" : "Check in on-chain"}</button>
              </div>
            )}
            {!isMe && <p className="dim" style={{ fontSize: 12, marginTop: 14 }}>Viewing only. Actions give you a line to paste into your AI.</p>}
          </div>

          <div>
            {quests.map((q) => {
              const done = q.tasks.filter((t) => t.done).length;
              return (
                <div className="card" key={q.id} style={{ marginBottom: 14 }}>
                  <div className="row"><h3 style={{ fontSize: 22 }}>{q.name}</h3><span className="pill" style={{ marginLeft: "auto" }}>{done}/{q.tasks.length}</span></div>
                  {q.tasks.map((t) => (
                    <div key={t.id} className={`task ${t.done ? "done" : ""}`}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ fontSize: 15 }}>{t.label}</b>
                        <div className="dim" style={{ fontSize: 12 }}>{t.needsProof ? "Proof-of-Action: your real transaction is checked on-chain" : t.type.replaceAll("_", " ").toLowerCase()} · +{t.points}</div>
                        {t.needsProof && !t.done && me.hasPass && (
                          <input placeholder="Paste your tx hash 0x…" value={proofTx[`${q.id}-${t.id}`] || ""} onChange={(e) => setProofTx({ ...proofTx, [`${q.id}-${t.id}`]: e.target.value })}
                            style={{ marginTop: 8, width: "100%", height: 38, borderRadius: 10, border: "1px solid var(--line)", background: "#0B0D10", color: "var(--ink)", padding: "0 10px", font: "12px 'JetBrains Mono'" }} />
                        )}
                      </div>
                      {t.done ? <span className="pill ok">Done</span> : me.hasPass ? (
                        <button className="btn sm" disabled={busy} onClick={() => (t.needsProof ? attestThenOpen(q, t) : open("task", { campaignId: q.id, taskId: t.id }, t.label))}>{t.needsProof ? "Verify" : "Claim"}</button>
                      ) : <span className="pill">Pass needed</span>}
                    </div>
                  ))}
                  {done === q.tasks.length && q.tasks.length > 0 && !q.badgeClaimed && (
                    <button className="btn" style={{ marginTop: 14 }} onClick={() => open("claim", { campaignId: q.id }, `Claim ${q.name} badge`)}>Claim badge</button>)}
                  {q.badgeClaimed && <p style={{ marginTop: 12, color: "var(--lime)", fontWeight: 700 }}>Badge claimed ✓</p>}
                </div>
              );
            })}
            <p className="dim" style={{ fontSize: 12 }}>Points and badges are not tokens and have no cash value.</p>
          </div>
        </div>
      )}

      {viewAddr && !me && <p className="mute">Loading…</p>}

      {sheet && (
        <div className="sheet" onClick={() => !busy && setSheet(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 22 }}>{sheet.title}</h3>
            <div className="pvc">
              <div><span>Action</span><b>{sheet.tx.summary}</b></div>
              <div><span>Contract</span><a href={`https://bscscan.com/address/${sheet.tx.to}`} target="_blank" rel="noreferrer"><b>{short(sheet.tx.to)}</b></a></div>
              <div><span>Cost</span><b>gas only (value 0 BNB)</b></div>
              <div><span>Safety</span><b style={{ color: "var(--lime)" }}>No tokens leave your wallet</b></div>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
              {isMe && <button className="btn" disabled={busy} onClick={signInWallet}>{busy ? "Waiting for wallet…" : "Sign in my wallet"}</button>}
              <button className={isMe ? "btn ghost" : "btn"} onClick={copyAI}>Copy for my AI</button>
            </div>
            <details style={{ marginTop: 14 }}><summary className="dim" style={{ fontSize: 13, cursor: "pointer" }}>What your AI runs</summary>
              <div className="copybox" style={{ marginTop: 8 }}>{sheet.tx.baw.preview}</div></details>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.err ? "err" : ""}`}>{toast.msg}</div>}
    </main>
  );
}
