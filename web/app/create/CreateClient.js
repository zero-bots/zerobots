"use client";
import { useEffect, useMemo, useState } from "react";
import { encodeFunctionData, isAddress, parseAbi } from "viem";
import { connect, sendTx } from "../../lib/wallet";
import { ADDR } from "../../lib/chain";
import WherePaste from "../../components/WherePaste";
import { copy as copyClip } from "../../lib/copy";
import CampaignCover from "../../components/CampaignCover";
import { TEMPLATES, GOALS, KINDS } from "./templates";

// Campaign builder for other projects (6 steps + live preview): produces setCreator (for the ZeroBots owner),
// createCampaign and addTask calls for QuestRegistry. Branding and bonus links go into metadataURI as a data: JSON URI
// that /c/[id] reads. Only the owner and allowlisted creators can create; everyone else sends a prefilled GitHub request.
const abi = parseAbi([
  "function setCreator(address creator, bool allowed)",
  "function createCampaign(string name, string metadataURI, uint64 startTime, uint64 endTime) returns (uint256)",
  "function addTask(uint256 campaignId, uint8 taskType, address target, uint256 amount, uint32 points, string label) returns (uint256)",
]);
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
// Every task type is one QuestRegistry already verifies on-chain.
const TYPES = [
  { v: 4, k: "CONTRACT_CALL", label: "Use our app: a real tx to our contract", needsTarget: true, amount: false, card: (t) => `A real transaction to ${isAddress(t.target) ? short(t.target) : "your contract"}${t.method ? ` · ${t.method.split("(")[0]}()` : ""} · value 0` },
  { v: 2, k: "HOLD_EXTERNAL_NFT", label: "Hold our NFT", needsTarget: true, amount: true, card: (t) => `Hold at least ${t.amount || 1} NFT from ${isAddress(t.target) ? short(t.target) : "your collection"}` },
  { v: 3, k: "HOLD_TOKEN", label: "Hold our token (min amount, smallest unit)", needsTarget: true, amount: true, card: (t) => `Hold at least ${t.amount || 0} (smallest unit) of ${isAddress(t.target) ? short(t.target) : "your token"}` },
  { v: 0, k: "CHECKIN_STREAK", label: "Daily check-in streak (days)", needsTarget: false, amount: true, card: (t) => `Check in on ZeroBots ${t.amount || 1} days in a row` },
  { v: 1, k: "HOLD_PASS", label: "Hold a ZeroBots Human Pass", needsTarget: false, amount: false, card: () => "Hold a ZeroBots Human Pass (needs an Agent ID)" },
];
const ty = (t) => TYPES.find((x) => x.v === Number(t.type));
const BONUS = [{ k: "x", label: "Follow on X" }, { k: "tg", label: "Join Telegram" }, { k: "link", label: "Visit a link" }, { k: "quiz", label: "Quiz or form" }];
const STEPS = ["Project", "Branding", "Tasks", "Bonus", "Schedule", "Review"];
const ZERO = "0x0000000000000000000000000000000000000000";
const blank = () => ({ type: 4, target: "", method: "", amount: "0", points: "20", label: "" });
const https = (u) => !u || /^https:\/\/\S+$/.test(u);
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const mono = (s) => (s || "").replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "ZB";

// Checks an image link in the browser: logo square and at least 256 px, cover 3:1 (1500x500 best).
function useImg(url, kind) {
  const [r, setR] = useState(null);
  useEffect(() => {
    if (!url || !https(url)) { setR(null); return; }
    const im = new Image(); let live = true;
    im.onload = () => {
      if (!live) return;
      const w = im.naturalWidth, h = im.naturalHeight, q = w / h;
      setR(kind === "logo"
        ? (Math.abs(q - 1) > 0.05 ? `Logo is ${w}x${h}: use a square image.` : w < 256 ? `Logo is ${w}px: use at least 256x256.` : "ok")
        : (Math.abs(q - 3) > 0.15 ? `Cover is ${w}x${h}: use 3:1, best 1500x500.` : w < 1200 ? `Cover is ${w}px wide: 1500x500 looks sharper.` : "ok"));
    };
    im.onerror = () => live && setR("Could not load this image link.");
    im.src = url;
    return () => { live = false; };
  }, [url, kind]);
  return r;
}

// Functions players can call on a contract (verified ABI, or bytecode + 4-byte names) for the CONTRACT_CALL picker.
const abiCache = {};
function useFns(addr) {
  const [r, setR] = useState(null);
  useEffect(() => {
    if (!isAddress(addr || "")) { setR(null); return; }
    let live = true; const k = addr.toLowerCase();
    (abiCache[k] ||= fetch(`/api/abi?address=${addr}`).then((x) => x.json()).catch(() => ({ error: "Could not read this contract." })))
      .then((j) => live && setR(j));
    setR({ loading: true });
    return () => { live = false; };
  }, [addr]);
  return r;
}

function MethodField({ t, onChange }) {
  const r = useFns(t.target);
  const fns = r?.functions || [];
  const [own, setOwn] = useState(false);
  useEffect(() => { // a template's plain name ("mint") becomes the full signature once the contract's functions are known
    const m = t.method && !t.method.includes("(") && fns.find((x) => x.name === t.method);
    if (m) onChange(m.sig);
  }, [fns, t.method]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!isAddress(t.target || "")) return null;
  return (
    <label>Function players call <span className="dim xs">{r?.loading ? "reading the contract…" : r?.source ? `(${r.source})` : ""}</span>
      {fns.length && !own ? (
        <select className="inp mono" value={t.method} onChange={(e) => (e.target.value === "__own" ? setOwn(true) : onChange(e.target.value))}>
          <option value="">Any transaction to this contract</option>
          {fns.map((f) => <option key={f.selector} value={f.sig}>{f.sig}{f.payable ? " · payable" : ""}</option>)}
          <option value="__own">Type it myself…</option>
        </select>
      ) : <input className="inp mono" value={t.method} onChange={(e) => onChange(e.target.value.trim())} maxLength={80} placeholder="swap (optional)" />}
      {r?.error && <span className="xs cb-warn">{r.error}</span>}
    </label>);
}

function Preview({ p, tasks, bonus }) {
  return (
    <div className="cb-prev" aria-label="Campaign preview">
      <CampaignCover name={p.name || "Your campaign"} project={p.project || "Your project"} cover={p.cover && https(p.cover) ? p.cover : null} logo={p.logo && https(p.logo) ? p.logo : null} accent={p.accent} />
      <div className="cb-ph">
        {p.logo && https(p.logo) ? <span className="cp-logo" style={{ width: 56, height: 56 }}><img src={p.logo} alt="" width="56" height="56" /></span>
          : <span className="cp-logo mono" style={{ width: 56, height: 56, "--c": p.accent }}><b data-no-i18n>{mono(p.project || p.name)}</b></span>}
        <div><b className="cb-pn" data-no-i18n>{p.name || "Your campaign"}</b><span className="dim xs" data-no-i18n>{p.project || "Your project"}</span></div>
      </div>
      <ol className="cb-tasks">{tasks.map((t, i) => (
        <li key={i}><i data-no-i18n>{i + 1}</i><div><b data-no-i18n>{t.label || "What the player does"}</b><span className="dim xs">{ty(t).card(t)}</span></div><em data-no-i18n>+{t.points || 0}</em></li>))}
      </ol>
      {bonus.some((b) => b.url) && <div className="cb-bon"><span className="dim xs">Bonus · not verified on-chain · 0 points</span>
        {bonus.filter((b) => b.url).map((b, i) => <span key={i} className="cb-bl">{b.label || BONUS.find((x) => x.k === b.kind)?.label} ↗</span>)}</div>}
      <p className="dim xs">Only Binance Agent ID holders can finish · finishers claim a soulbound badge</p>
    </div>);
}

export default function CreateClient() {
  const [step, setStep] = useState(-1); // -1 = pick a template first
  const [p, setP] = useState({ project: "", name: "", description: "", website: "", x: "", logo: "", cover: "", accent: "#C6FF3D", start: "", days: "30", hub: false });
  const [tasks, setTasks] = useState([blank()]);
  const [bonus, setBonus] = useState([]);
  const [pick, setPick] = useState(TEMPLATES[0].id);
  const [info, setInfo] = useState(null);
  const [me, setMe] = useState("");
  const [allowed, setAllowed] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/creator").then((r) => r.json()).then(setInfo).catch(() => {}); }, []);
  const logoChk = useImg(p.logo.trim(), "logo"), coverChk = useImg(p.cover.trim(), "cover");

  const f = (k) => ({ value: p[k], onChange: (e) => setP((o) => ({ ...o, [k]: e.target.value })) });
  const set = (i, k, v) => setTasks((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i, d) => setTasks((t) => { const n = [...t]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const setB = (i, k, v) => setBonus((b) => b.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const use = (t) => { setTasks(t.tasks.map((x) => ({ target: "", method: "", amount: "0", ...x }))); if (t.name && !p.name) setP((o) => ({ ...o, name: t.name })); setStep(0); setTimeout(() => document.getElementById("cb-form")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
  useEffect(() => { // ?template=<id> (from /from-galxe and the docs)
    const id = new URLSearchParams(location.search).get("template");
    const t = TEMPLATES.find((x) => x.id === id); if (t) { setPick(t.id); use(t); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const errs = useMemo(() => {
    const e = [[], [], [], [], [], []];
    if (!p.project.trim()) e[0].push("Write your project name.");
    if (!p.name.trim()) e[0].push("Give the campaign a name.");
    if (!https(p.website.trim()) || !https(p.x.trim())) e[0].push("Links must start with https://");
    if (!https(p.logo.trim()) || !https(p.cover.trim())) e[1].push("Image links must start with https://");
    if (!tasks.length) e[2].push("Add at least one task.");
    tasks.forEach((t, i) => {
      if (!t.label.trim()) e[2].push(`Task ${i + 1}: write what the player does.`);
      if (ty(t).needsTarget && !isAddress(t.target)) e[2].push(`Task ${i + 1}: paste your contract address (0x…).`);
      if (ty(t).amount && !/^\d+$/.test(t.amount)) e[2].push(`Task ${i + 1}: amount must be a whole number.`);
      if (!/^\d+$/.test(t.points) || Number(t.points) < 1 || Number(t.points) > 100) e[2].push(`Task ${i + 1}: points from 1 to 100.`);
    });
    bonus.forEach((b, i) => { if (b.url && !https(b.url.trim())) e[3].push(`Bonus ${i + 1}: the link must start with https://`); });
    if (p.start && Number.isNaN(Date.parse(p.start))) e[4].push("Pick a valid start date.");
    return e;
  }, [p, tasks, bonus]);
  const allErrs = errs.flat();

  const meta = useMemo(() => {
    const m = { v: 1, project: p.project.trim(), description: p.description.trim().slice(0, 280), logo: p.logo.trim(), cover: p.cover.trim(), accent: p.accent, website: p.website.trim(), x: p.x.trim(), methods: tasks.map((t) => t.method?.trim() || ""),
      bonus: bonus.filter((b) => b.url.trim()).map((b) => ({ kind: b.kind, label: (b.label.trim() || BONUS.find((x) => x.k === b.kind)?.label || "").slice(0, 40), url: b.url.trim() })) };
    Object.keys(m).forEach((k) => (m[k] === "" || (Array.isArray(m[k]) && !m[k].some(Boolean))) && delete m[k]);
    return m;
  }, [p, tasks, bonus]);
  const metaURI = `data:application/json;base64,${b64(JSON.stringify(meta))}`;

  const id = info?.nextCampaignId;
  const txs = useMemo(() => {
    if (allErrs.length || id == null) return [];
    const now = Math.floor(Date.now() / 1000), start = p.start ? Math.max(now, Math.floor(Date.parse(p.start) / 1000)) : now;
    const end = Number(p.days) > 0 ? start + Number(p.days) * 86400 : 0;
    return [
      { what: `Create campaign "${p.name.trim()}" (it will be #${id})`, data: encodeFunctionData({ abi, functionName: "createCampaign", args: [p.name.trim(), metaURI, BigInt(start), BigInt(end)] }) },
      ...tasks.map((t, i) => ({ what: `Add task ${i + 1}: ${t.label.trim()} (+${t.points} points)`, data: encodeFunctionData({ abi, functionName: "addTask", args: [BigInt(id), Number(t.type), ty(t).needsTarget ? t.target : ZERO, BigInt(ty(t).amount ? t.amount || "0" : "0"), Number(t.points), t.label.trim()] }) })),
    ];
  }, [allErrs.length, id, p, tasks, metaURI]);
  const grant = me && isAddress(me) ? encodeFunctionData({ abi, functionName: "setCreator", args: [me, true] }) : null;

  const prompt = txs.length ? [
    `Use my Binance Agentic Wallet on BNB Chain (chain 56) to send these ${txs.length} ZeroBots transactions in order. For each step: run baw contract-call preview, show me parsedTx, risks and authorityChanges in one short line, then ask "Execute step N? (yes/no)". Only run contract-call execute after I reply yes. Value 0 BNB for all.`,
    `Contract (ZeroBots QuestRegistry, check it on https://zerobots.network/contracts): ${ADDR.registry}`,
    ...txs.map((t, i) => `${i + 1}. ${t.what}\n   Data: ${t.data}`),
    `If step 1 fails with NotCreator, stop: this wallet is not allowed to create campaigns yet.`,
  ].join("\n") : "";

  const copy = () => copyClip(prompt).then((y) => setMsg(y ? "Copied ✓ Paste it in Binance AI Pro" : "Copy blocked: open Show the message, long-press → Copy"));
  const check = async () => {
    try { const a = await connect(); setMe(a); const j = await (await fetch(`/api/creator?address=${a}`)).json(); setAllowed(!!j.isCreator); setInfo(j); }
    catch (e) { setMsg(e.message || "Could not connect"); }
  };
  const send = async () => {
    setBusy(true);
    try { for (const [i, t] of txs.entries()) { setMsg(`Approve step ${i + 1} of ${txs.length} in your wallet…`); await sendTx(me, { to: ADDR.registry, data: t.data }); } setMsg(`All sent ✓ Your campaign page: zerobots.network/c/${id}`); }
    catch (e) { setMsg(e?.message?.slice(0, 140) || "Cancelled"); } finally { setBusy(false); }
  };
  // shortcut: GitHub accepts issue links up to about 8k characters, so the body is cut at 7000; the dev section has the full calldata.
  const issue = `https://github.com/zero-bots/zerobots/issues/new?${new URLSearchParams({
    title: `Campaign request: ${p.project.trim() || "my project"}`,
    labels: "campaign",
    body: [
      `**Project:** ${p.project.trim()}`, `**Campaign:** ${p.name.trim()}`, `**Website / X:** ${[p.website.trim(), p.x.trim()].filter(Boolean).join(" · ")}`,
      `**Creator wallet:** ${me || "0x… (connect on /create to fill this in)"}`, "", "**Tasks:**",
      ...tasks.map((t, i) => `${i + 1}. ${t.label || "…"} — ${ty(t).k}${t.target ? `, contract \`${t.target}\`` : ""}${t.method ? `, method \`${t.method}\`` : ""}, +${t.points} points`),
      ...(meta.bonus ? ["", "**Bonus links (not verified):** " + meta.bonus.map((b) => `${b.label} ${b.url}`).join(" · ")] : []),
      ...(p.hub ? ["", "**Daily Hub:** please review our daily function for the Daily Hub (gas-only, value 0, no approvals)."] : []),
      "", `**Calldata (to QuestRegistry \`${ADDR.registry}\`, value 0):**`,
      grant ? `- owner: setCreator(${me}, true) → \`${grant}\`` : "- owner: setCreator(<creator wallet>, true)",
      ...txs.map((t, i) => `- ${i + 1}. ${t.what} → \`${t.data}\``),
      "", "I understand ZeroBots points are not tokens and the contracts are not audited.",
    ].join("\n").slice(0, 7000),
  })}`;
  const cur = TEMPLATES.find((t) => t.id === pick);

  return (
    <main className="wrap ag cr">
      <div className="cb-ban"><b>Building for the hackathon? Need real Agent ID users?</b><span className="mute">Open a free campaign pointing at your contract. Every player is a real Binance Agent ID, and your campaign page shows the proof.</span></div>
      <h1>Create a campaign</h1>
      <p className="mute lead">Run a quest on ZeroBots that only Binance Agent ID holders can finish: one Agent ID, one player, no bot farms. You send the transactions from your own wallet. ZeroBots never holds your keys.</p>
      <ul className="cb-free" aria-label="Pricing">
        <li><b>Free</b><span>Creating a campaign costs nothing</span></li>
        <li><b>No fees</b><span>ZeroBots takes no cut and has no token</span></li>
        <li><b>Gas only</b><span>Players pay their own small BNB gas</span></li>
        <li><b>Reviewed</b><span>New creator wallets are approved by the ZeroBots team</span></li>
      </ul>

      <section className="cb-tpl" aria-label="Templates">
        <div className="cb-th"><b>Start from a template</b><a className="dim xs cb-galxe" href="/from-galxe">Moving from Galxe? →</a></div>
        <div className="cb-chips" role="group" aria-label="By goal"><span className="dim xs">Goal</span>{GOALS.map((t) => <button type="button" key={t.id} className={pick === t.id ? "on" : ""} aria-pressed={pick === t.id} onClick={() => setPick(t.id)}>{t.title}</button>)}</div>
        <div className="cb-chips" role="group" aria-label="By project type"><span className="dim xs">Project</span>{KINDS.map((t) => <button type="button" key={t.id} className={pick === t.id ? "on" : ""} aria-pressed={pick === t.id} onClick={() => setPick(t.id)}>{t.title}</button>)}</div>
        {cur && <div className="cb-tsel">
          <div className="cb-tsh"><span className="cb-tt">{cur.title}</span><span className="dim xs">{cur.sub}</span></div>
          <div className="cb-tmini">{cur.tasks.map((x, i) => <span key={i} className="cb-mini"><b>{x.label}</b><span className="dim xs">{ty(x).card(x)} · +{x.points}</span></span>)}</div>
          <div className="cb-tact"><button type="button" className="btn sm" onClick={() => use(cur)}>Use this template</button>{step < 0 && <button type="button" className="linkb xs" onClick={() => setStep(0)}>Or start from scratch</button>}</div>
        </div>}
      </section>

      {step >= 0 && <div className="cr-grid" id="cb-form">
        <section className="ep">
          <nav className="cb-steps" aria-label="Steps">{STEPS.map((s, i) => (
            <button type="button" key={s} className={`${i === step ? "on" : ""}${errs[i].length ? " bad" : ""}`} aria-current={i === step ? "step" : undefined} onClick={() => setStep(i)}><i>{i + 1}</i><span>{s}</span></button>))}
          </nav>

          {step === 0 && <>
            <label>Project name<input className="inp" {...f("project")} maxLength={40} placeholder="PancakeSwap" /></label>
            <label>Campaign name<input className="inp" {...f("name")} maxLength={48} placeholder="PancakeSwap: first swap" /></label>
            <label>Short description<textarea className="inp cb-ta" {...f("description")} maxLength={280} placeholder="What players do and why it matters." /></label>
            <div className="cr-two"><label>Website<input className="inp" {...f("website")} placeholder="https://…" /></label><label>X profile<input className="inp" {...f("x")} placeholder="https://x.com/…" /></label></div>
          </>}
          {step === 1 && <>
            <label>Logo link (square, at least 256x256)<input className="inp" {...f("logo")} placeholder="https://…/logo.png" /></label>
            {logoChk && <p className={`xs ${logoChk === "ok" ? "cb-ok" : "cb-warn"}`}>{logoChk === "ok" ? "Logo looks good ✓" : logoChk}</p>}
            <label>Cover link (1500x500, 3:1)<input className="inp" {...f("cover")} placeholder="https://…/cover.png" /></label>
            {coverChk && <p className={`xs ${coverChk === "ok" ? "cb-ok" : "cb-warn"}`}>{coverChk === "ok" ? "Cover looks good ✓" : coverChk}</p>}
            <label>Accent colour<input type="color" className="inp cb-col" {...f("accent")} /></label>
            <p className="dim xs">No logo? We show a monogram tile. No cover? We show a gradient in your accent colour.</p>
          </>}
          {step === 2 && <>
            <p className="dim xs" style={{ margin: "10px 0 0" }}>Every task is checked on BNB Chain. Players earn its points when it is verified; finishing all tasks unlocks the soulbound badge. Points are not tokens and have no cash value.</p>
            {tasks.map((t, i) => (
              <div key={i} className="cr-task">
                <div className="row"><b className="xs">Task {i + 1}</b>
                  <span className="cb-tbtn">
                    <button type="button" aria-label={`Move task ${i + 1} up`} disabled={!i} onClick={() => move(i, -1)}>↑</button>
                    <button type="button" aria-label={`Move task ${i + 1} down`} disabled={i === tasks.length - 1} onClick={() => move(i, 1)}>↓</button>
                    {tasks.length > 1 && <button type="button" aria-label={`Remove task ${i + 1}`} onClick={() => setTasks((x) => x.filter((_, j) => j !== i))}>✕</button>}
                  </span></div>
                <div className="cb-row2">
                  <label>What the player does<input className="inp" value={t.label} onChange={(e) => set(i, "label", e.target.value)} maxLength={60} placeholder="Make your first swap" /></label>
                  <label className="cb-pts">Points<input className="inp" inputMode="numeric" value={t.points} onChange={(e) => set(i, "points", e.target.value.trim())} aria-label={`Points for task ${i + 1}`} /></label>
                </div>
                <label>How we check it<select className="inp" value={t.type} onChange={(e) => set(i, "type", e.target.value)}>{TYPES.map((x) => <option key={x.v} value={x.v}>{x.label}</option>)}</select></label>
                {ty(t).needsTarget && <label>{Number(t.type) === 4 ? "Your contract address (verified on BscScan)" : Number(t.type) === 2 ? "NFT collection address" : "Token address"}<input className="inp mono" value={t.target} onChange={(e) => set(i, "target", e.target.value.trim())} placeholder="0x…" /></label>}
                {Number(t.type) === 4 && <MethodField t={t} onChange={(v) => set(i, "method", v)} />}
                {ty(t).amount && <label>{Number(t.type) === 0 ? "Days in a row" : "Minimum amount"}<input className="inp" inputMode="numeric" value={t.amount} onChange={(e) => set(i, "amount", e.target.value.trim())} /></label>}
              </div>))}
            {tasks.length < 10 && <button type="button" className="btn ghost sm" onClick={() => setTasks((t) => [...t, blank()])}>+ Add a task</button>}
          </>}
          {step === 3 && <>
            <p className="cb-note xs"><b>Optional bonus links</b> such as following your X. They are shown on your campaign page as <b>Bonus · not verified on-chain · 0 points</b>, and never count toward points, the badge or HumanScore.</p>
            {bonus.map((b, i) => (
              <div key={i} className="cr-task">
                <div className="row"><b className="xs">Bonus {i + 1}</b><span className="cb-tbtn"><button type="button" aria-label={`Remove bonus ${i + 1}`} onClick={() => setBonus((x) => x.filter((_, j) => j !== i))}>✕</button></span></div>
                <div className="cr-two">
                  <label>Kind<select className="inp" value={b.kind} onChange={(e) => setB(i, "kind", e.target.value)}>{BONUS.map((x) => <option key={x.k} value={x.k}>{x.label}</option>)}</select></label>
                  <label>Button text<input className="inp" value={b.label} onChange={(e) => setB(i, "label", e.target.value)} maxLength={40} placeholder={BONUS.find((x) => x.k === b.kind)?.label} /></label>
                </div>
                <label>Link<input className="inp" value={b.url} onChange={(e) => setB(i, "url", e.target.value.trim())} placeholder="https://…" /></label>
              </div>))}
            {bonus.length < 4 && <button type="button" className="btn ghost sm" onClick={() => setBonus((x) => [...x, { kind: x.length ? "link" : "x", label: "", url: "" }])}>+ Add a bonus link</button>}
            <p className="dim xs">You can skip this step.</p>
          </>}
          {step === 4 && <>
            <label>Start (empty = right away)<input type="datetime-local" className="inp" {...f("start")} /></label>
            <label>Runs for<select className="inp" {...f("days")}><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="0">No end date</option></select></label>
            <label className="cb-chk"><input type="checkbox" checked={p.hub} onChange={(e) => setP((o) => ({ ...o, hub: e.target.checked }))} /><span>Also ask to list our daily function in the Daily Hub (optional; ZeroBots reviews it first: verified source, value 0, no approvals)</span></label>
          </>}
          {step === 5 && <>
            {allErrs.length ? <ul className="cr-errs">{allErrs.map((e) => <li key={e}>{e}</li>)}</ul> : (
              <ol className="cr-steps">{txs.map((t, i) => <li key={i}><span>{t.what}</span><code>{t.data.slice(0, 10)}…</code></li>)}</ol>)}
            <p className="dim xs">To: QuestRegistry <code>{short(ADDR.registry)}</code> · Value 0 · Gas only. {id != null && `Your campaign page: zerobots.network/c/${id}`}</p>
            <WherePaste compact />
            <div className="cr-btns">
              <button type="button" className="btn sm" disabled={!txs.length} onClick={copy}>Copy for Binance AI Pro</button>
              {!me ? <button type="button" className="btn ghost sm" onClick={check}>Connect wallet</button>
                : allowed ? <button type="button" className="btn ghost sm" disabled={!txs.length || busy} onClick={send}>{busy ? "Sending…" : `Send from ${short(me)}`}</button>
                  : <a className="btn ghost sm" href={issue} target="_blank" rel="noreferrer">Request creator access</a>}
            </div>
            {me && allowed === false && <p className="xs" style={{ color: "var(--coral)" }}>{short(me)} is not a creator yet. Send the request: the ZeroBots team reviews it and approves your wallet on-chain (setCreator), then you send.</p>}
            {!me && <a className="dim xs" href={issue} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Request a campaign on GitHub (prefilled)</a>}
            {msg && <p className="cr-msg" role="status">{msg}</p>}
            {prompt && <details className="fold"><summary>Show the message</summary><pre className="cr-pre">{prompt}</pre></details>}
            <details className="fold"><summary>For developers</summary>
              <p className="dim xs">metadataURI JSON (read by zerobots.network/c/{id ?? "N"}):</p><pre className="cr-pre">{JSON.stringify(meta, null, 2)}</pre>
              {grant && <><p className="dim xs">Owner approves the creator: setCreator({short(me)}, true)</p><pre className="cr-pre">{grant}</pre></>}
              {txs.map((t, i) => <div key={i}><p className="dim xs">{i + 1}. {t.what}</p><pre className="cr-pre">{t.data}</pre></div>)}
            </details>
          </>}

          <div className="cb-nav">
            <button type="button" className="btn ghost sm" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
            {step < 5 && <button type="button" className="btn sm" onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1]} →</button>}
          </div>
          {errs[step]?.length > 0 && step < 5 && <ul className="cr-errs">{errs[step].map((e) => <li key={e}>{e}</li>)}</ul>}
        </section>

        <section className="cr-out"><span className="dim xs">Live preview</span><Preview p={p} tasks={tasks} bonus={bonus} /></section>
      </div>}
    </main>
  );
}
