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
  { v: 0, k: "CHECKIN_STREAK", label: "Daily check-in streak (days)", needsTarget: false, amount: true, card: (t) => <>Check in on ZeroBots <span data-no-i18n>{t.amount || 1}</span> {Number(t.amount || 1) === 1 ? "day in a row" : "days in a row"}</> },
  { v: 1, k: "HOLD_PASS", label: "Hold a ZeroBots Human Pass", needsTarget: false, amount: false, card: () => "Hold a ZeroBots Human Pass (needs an Agent ID)" },
];
const ty = (t) => TYPES.find((x) => x.v === Number(t.type));
const BONUS = [{ k: "x", label: "Follow on X" }, { k: "tg", label: "Join Telegram" }, { k: "link", label: "Visit a link" }, { k: "quiz", label: "Quiz or form" }];
const STEPS = ["Basics", "Tasks", "Rewards & dates", "Review"];
// Who can join: level 1 is enforced on-chain for every campaign; level 2 adds a HumanScore floor shown to players and applied
// in the CSV export (the contract does not check it); level 3 also adds a check-in streak task, which the contract verifies.
const LEVELS = [
  { v: 1, t: "Agent ID only", d: "Every player holds a Binance Agent ID. Always on, checked on-chain." },
  { v: 2, t: "+ minimum HumanScore", d: "Shown to players and applied in your CSV export. Not checked by the contract." },
  { v: 3, t: "+ check-in streak", d: "Adds a daily check-in streak task, verified on-chain." },
];
const DRAFT = "zb.create.draft";
const pack = (x) => encodeURIComponent(JSON.stringify(x));
const unpack = (h) => { try { const j = JSON.parse(decodeURIComponent(h)); return j && typeof j === "object" ? j : null; } catch { return null; } };
const IC = {
  rocket: "M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 11a12 12 0 0 1 11-8 12 12 0 0 1-8 11l-3 1-1-1-1-1 2-2zM15 9h.01",
  swap: "M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7",
  gem: "M6 3h12l3 6-9 12L3 9l3-6zM3 9h18",
  coin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5c0-1 1.3-1.5 3-1.5s3 .7 3 2-1.3 1.6-3 2-3 .8-3 2 1.3 2 3 2 3-.5 3-1.5M12 6v2M12 16v2",
  drop: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  flame: "M12 3c1 3 4 4.5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7",
  code: "M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14",
  play: "M7 4v16l13-8L7 4z",
  bot: "M12 3v3M6 8h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM9 13h.01M15 13h.01",
  plus: "M12 5v14M5 12h14",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5",
  shield: "M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z",
  gift: "M4 10h16v10H4zM2 7h20v3H2zM12 7v13M12 7s-1-4-4-4-2 4 4 4zm0 0s1-4 4-4 2 4-4 4z",
  fuel: "M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3",
  check: "M5 12l5 5 9-10",
};
const TIC = { onboarding: "rocket", swap: "swap", mint: "gem", stake: "coin", lp: "drop", hold: "coin", streak: "flame", journey: "route", contract: "code", dex: "swap", nft: "gem", game: "play", meme: "flame", launchpad: "rocket", agent: "bot" };
const Ic = ({ k, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IC[k]} /></svg>;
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
      {p.reward?.trim() && <div className="cb-rw"><span className="dim xs">Reward from {p.project || "the project"}, sent by them</span><b data-no-i18n>{p.reward}</b></div>}
      <p className="dim xs">{p.level >= 2 ? <>Agent ID holders with HumanScore <span data-no-i18n>{p.minScore || 0}</span>+ can finish</> : "Only Binance Agent ID holders can finish"} · finishers claim a soulbound badge</p>
    </div>);
}

export default function CreateClient() {
  const [step, setStep] = useState(-1); // -1 = pick a template first
  const [p, setP] = useState({ project: "", name: "", description: "", website: "", x: "", logo: "", cover: "", accent: "#C6FF3D", start: "", days: "30", hub: false, level: 1, minScore: "40", reward: "", unlisted: false });
  const [tasks, setTasks] = useState([blank()]);
  const [bonus, setBonus] = useState([]);
  const [by, setBy] = useState("goal");
  const [chosen, setChosen] = useState("");
  const [draft, setDraft] = useState(null);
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
  const open = () => setTimeout(() => document.getElementById("cb-form")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  const use = (t) => { setChosen(t.id); setTasks(t.tasks.map((x) => ({ target: "", method: "", amount: "0", ...x }))); if (t.name && !p.name) setP((o) => ({ ...o, name: t.name })); setStep(0); open(); };
  const load = (d) => { if (d.p) setP((o) => ({ ...o, ...d.p })); if (Array.isArray(d.tasks) && d.tasks.length) setTasks(d.tasks.slice(0, 10).map((x) => ({ ...blank(), ...x }))); if (Array.isArray(d.bonus)) setBonus(d.bonus.slice(0, 4)); setStep(Number.isInteger(d.step) ? Math.min(Math.max(d.step, 0), 3) : 0); open(); };
  useEffect(() => { // #d=<json> (preview link, "Duplicate" on a campaign page), ?template=<id> (from /from-galxe), else offer the saved draft
    const h = location.hash.match(/^#d=(.+)$/)?.[1], d = h && unpack(h);
    if (d) { load({ ...d, step: 0 }); history.replaceState(null, "", location.pathname + location.search); return; }
    const id = new URLSearchParams(location.search).get("template");
    const t = TEMPLATES.find((x) => x.id === id); if (t) { use(t); return; }
    try { const j = JSON.parse(localStorage.getItem(DRAFT) || "null"); if (j?.p && (j.p.name || j.p.project)) setDraft(j); } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // autosave on this device while building
    if (step < 0) return;
    const id = setTimeout(() => { try { localStorage.setItem(DRAFT, JSON.stringify({ p, tasks, bonus, step, at: Date.now() })); } catch {} }, 400);
    return () => clearTimeout(id);
  }, [p, tasks, bonus, step]);
  // level 3 needs a check-in streak task (the only part of it the contract checks)
  useEffect(() => { if (p.level === 3 && !tasks.some((t) => Number(t.type) === 0)) setTasks((t) => [...t, { ...blank(), type: 0, amount: "3", points: "20", label: "3-day check-in streak" }].slice(0, 10)); }, [p.level]); // eslint-disable-line react-hooks/exhaustive-deps
  const shareLink = () => `${location.origin}/create#d=${pack({ p: { ...p, start: "" }, tasks, bonus })}`;
  const copyLink = () => copyClip(shareLink()).then((y) => setMsg(y ? "Preview link copied ✓ Anyone with it sees this draft" : "Copy blocked"));

  const errs = useMemo(() => {
    const e = [[], [], [], []];
    if (!p.project.trim()) e[0].push("Write your project name.");
    if (!p.name.trim()) e[0].push("Give the campaign a name.");
    if (!https(p.website.trim()) || !https(p.x.trim())) e[0].push("Links must start with https://");
    if (!https(p.logo.trim()) || !https(p.cover.trim())) e[0].push("Image links must start with https://");
    if (!tasks.length) e[1].push("Add at least one task.");
    tasks.forEach((t, i) => {
      if (!t.label.trim()) e[1].push(`Task ${i + 1}: write what the player does.`);
      if (ty(t).needsTarget && !isAddress(t.target)) e[1].push(`Task ${i + 1}: paste your contract address (0x…).`);
      if (ty(t).amount && !/^\d+$/.test(t.amount)) e[1].push(`Task ${i + 1}: amount must be a whole number.`);
      if (!/^\d+$/.test(t.points) || Number(t.points) < 1 || Number(t.points) > 100) e[1].push(`Task ${i + 1}: points from 1 to 100.`);
    });
    bonus.forEach((b, i) => { if (b.url && !https(b.url.trim())) e[2].push(`Bonus ${i + 1}: the link must start with https://`); });
    if (p.start && Number.isNaN(Date.parse(p.start))) e[2].push("Pick a valid start date.");
    if (p.level >= 2 && (!/^\d+$/.test(p.minScore) || Number(p.minScore) > 100)) e[2].push("Minimum HumanScore: a whole number from 0 to 100.");
    return e;
  }, [p, tasks, bonus]);
  const allErrs = errs.flat();

  const meta = useMemo(() => {
    const m = { v: 1, project: p.project.trim(), description: p.description.trim().slice(0, 280), logo: p.logo.trim(), cover: p.cover.trim(), accent: p.accent, website: p.website.trim(), x: p.x.trim(), methods: tasks.map((t) => t.method?.trim() || ""),
      level: p.level > 1 ? p.level : "", minScore: p.level >= 2 ? Number(p.minScore) : "", reward: p.reward.trim().slice(0, 140), unlisted: p.unlisted || "",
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
  const list = by === "goal" ? GOALS.filter((t) => t.id !== "contract") : KINDS; // "Use my contract" = Start from scratch
  const card = (t) => (
    <button type="button" key={t.id} className={`cr-tc${chosen === t.id ? " on" : ""}`} aria-pressed={chosen === t.id} onClick={() => use(t)}>
      <span className="cr-ti"><Ic k={TIC[t.id] || "doc"} s={18} /></span>
      <span className="cr-tt"><b>{t.title}</b><span>{t.sub}</span></span>
    </button>);

  return (
    <main className="wrap ag cr cr2">
      <div className="cr-hero">
        <h1>Create a campaign</h1>
        <p className="mute">Quests only real Binance Agent ID holders can finish. Ready in about 2 minutes.</p>
        <ul className="cr-chips" aria-label="Pricing"><li>Free</li><li>No fees, no token</li><li>Players pay their own gas</li></ul>
      </div>

      <section className="cr-start" aria-labelledby="cr-sp">
        <div className="cr-sh">
          <h2 id="cr-sp">1. Pick a goal</h2>
          <div className="cr-seg" role="group" aria-label="Templates by">
            <button type="button" aria-pressed={by === "goal"} onClick={() => setBy("goal")}>By goal</button>
            <button type="button" aria-pressed={by === "kind"} onClick={() => setBy("kind")}>By project type</button>
          </div>
        </div>
        {draft && step < 0 && <div className="cr-draft"><Ic k="doc" s={18} /><span><b>Continue your draft</b><span className="dim xs" data-no-i18n>{draft.p.name || draft.p.project}</span></span>
          <button type="button" className="btn ghost sm" onClick={() => { load(draft); setDraft(null); }}>Continue</button>
          <button type="button" className="linkb xs" onClick={() => { localStorage.removeItem(DRAFT); setDraft(null); }}>Discard</button></div>}
        <div className="cr-tgrid">
          {list.map(card)}
          <button type="button" className={`cr-tc scratch${chosen === "scratch" ? " on" : ""}`} aria-pressed={chosen === "scratch"} onClick={() => { setChosen("scratch"); setStep(0); open(); }}>
            <span className="cr-ti"><Ic k="plus" s={18} /></span><span className="cr-tt"><b>Start from scratch</b><span>Add every task yourself</span></span>
          </button>
        </div>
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
            <details className="cr-more"><summary>Logo, cover and colour (optional)</summary>
            <label>Logo link (square, at least 256x256)<input className="inp" {...f("logo")} placeholder="https://…/logo.png" /></label>
            {logoChk && <p className={`xs ${logoChk === "ok" ? "cb-ok" : "cb-warn"}`}>{logoChk === "ok" ? "Logo looks good ✓" : logoChk}</p>}
            <label>Cover link (1500x500, 3:1)<input className="inp" {...f("cover")} placeholder="https://…/cover.png" /></label>
            {coverChk && <p className={`xs ${coverChk === "ok" ? "cb-ok" : "cb-warn"}`}>{coverChk === "ok" ? "Cover looks good ✓" : coverChk}</p>}
            <label>Accent colour<input type="color" className="inp cb-col" {...f("accent")} /></label>
            </details>
          </>}
          {step === 1 && <>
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
          {step === 2 && <>
            <fieldset className="cr-lv"><legend>Who can join</legend>
              {LEVELS.map((l) => <label key={l.v} className={`cr-lvo${p.level === l.v ? " on" : ""}`}><input type="radio" name="lv" checked={p.level === l.v} onChange={() => setP((o) => ({ ...o, level: l.v }))} /><span><b>Level <span data-no-i18n>{l.v}</span>: {l.t}</b><span className="dim xs">{l.d}</span></span></label>)}
            </fieldset>
            {p.level >= 2 && <label>Minimum HumanScore (0 to 100)<input className="inp" inputMode="numeric" {...f("minScore")} /></label>}
            <label>Reward from your project (optional)<input className="inp" {...f("reward")} maxLength={140} placeholder="Top 100 by points get our allowlist" /></label>
            <div className="cr-two">
              <label>Start<input type="datetime-local" className="inp" {...f("start")} /></label>
              <label>Runs for<select className="inp" {...f("days")}><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="0">No end date</option></select></label>
            </div>
            <details className="cr-more"><summary>More options</summary>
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
            <label className="cb-chk"><input type="checkbox" checked={p.unlisted} onChange={(e) => setP((o) => ({ ...o, unlisted: e.target.checked }))} /><span>Unlisted: only people with the link see it (hidden from ZeroBots lists)</span></label>
            <label className="cb-chk"><input type="checkbox" checked={p.hub} onChange={(e) => setP((o) => ({ ...o, hub: e.target.checked }))} /><span>Also ask to list our daily function in the Daily Hub (optional; ZeroBots reviews it first: verified source, value 0, no approvals)</span></label>
            </details>
          </>}
          {step === 3 && <>
            <p className="cr-rev xs"><Ic k="shield" s={16} />New creator wallets are reviewed by the ZeroBots team. You send any reward yourself: ZeroBots holds no prizes.</p>
            {allErrs.length ? <ul className="cr-errs">{allErrs.map((e) => <li key={e}>{e}</li>)}</ul> : (
              <ol className="cr-steps">{txs.map((t, i) => <li key={i}><span>{t.what}</span><code>{t.data.slice(0, 10)}…</code></li>)}</ol>)}
            <p className="dim xs">To: QuestRegistry <code>{short(ADDR.registry)}</code> · Value 0 · Gas only. {id != null && `Your campaign page: zerobots.network/c/${id}`}</p>
            <WherePaste compact />
            <div className="cr-btns">
              <button type="button" className="btn" disabled={!txs.length} onClick={copy}>Copy for Binance AI Pro</button>
              {!me ? <button type="button" className="btn ghost sm" onClick={check}>Connect wallet</button>
                : allowed ? <button type="button" className="btn ghost sm" disabled={!txs.length || busy} onClick={send}>{busy ? "Sending…" : `Send from ${short(me)}`}</button>
                  : info?.hasAgentId === false ? <a className="btn ghost sm" href="/#how">How to get an Agent ID</a>
                  : <a className="btn ghost sm" href={issue} target="_blank" rel="noreferrer">Request creator access</a>}
            </div>
            {me && allowed === false && info?.hasAgentId === false && <p className="xs" style={{ color: "var(--coral)" }}>Only wallets that hold a Binance Agent ID can ask to run a campaign, so every creator is a real, accountable person. {short(me)} has none yet.</p>}
            {me && allowed === false && info?.hasAgentId !== false && <p className="xs" style={{ color: "var(--coral)" }}>{short(me)} is not a creator yet. Send the request: the ZeroBots team reviews it and approves your wallet on-chain (setCreator), then you send.</p>}
            {!me && <a className="dim xs" href={issue} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Request a campaign on GitHub (prefilled)</a>}
            {msg && <p className="cr-msg" role="status">{msg}</p>}
            <button type="button" className="linkb xs" onClick={copyLink}>Copy a preview link of this draft</button>
            <a className="linkb xs" href="/from-galxe">Moving from Galxe? →</a>
            {prompt && <details className="fold"><summary>Show the message</summary><pre className="cr-pre">{prompt}</pre></details>}
            <details className="fold"><summary>For developers</summary>
              <p className="dim xs">metadataURI JSON (read by zerobots.network/c/{id ?? "N"}):</p><pre className="cr-pre">{JSON.stringify(meta, null, 2)}</pre>
              {grant && <><p className="dim xs">Owner approves the creator: setCreator({short(me)}, true)</p><pre className="cr-pre">{grant}</pre></>}
              {txs.map((t, i) => <div key={i}><p className="dim xs">{i + 1}. {t.what}</p><pre className="cr-pre">{t.data}</pre></div>)}
            </details>
          </>}

          <div className="cb-nav">
            <button type="button" className="btn ghost sm" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
            {step < 3 && <button type="button" className="btn" onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1]} →</button>}
          </div>
          {errs[step]?.length > 0 && step < 3 && <ul className="cr-errs">{errs[step].map((e) => <li key={e}>{e}</li>)}</ul>}
        </section>

        <section className="cr-out"><span className="dim xs">Live preview</span><Preview p={p} tasks={tasks} bonus={bonus} /></section>
      </div>}
    </main>
  );
}
