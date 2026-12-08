"use client";
import { useEffect, useMemo, useState } from "react";
import { encodeFunctionData, isAddress, parseAbi } from "viem";
import { connect, sendTx } from "../../lib/wallet";
import { ADDR } from "../../lib/chain";
import WherePaste from "../../components/WherePaste";
import { copy as copyClip } from "../../lib/copy";
import CampaignCover from "../../components/CampaignCover";
import { TEMPLATES, GOALS, KINDS } from "./templates";
import { SOCIAL_KINDS, socialOk, LINK_RULES } from "../../lib/socials";

// Campaign builder for other projects (4 steps + live preview): produces setCreator (for the ZeroBots owner),
// createCampaign and addTask calls for QuestRegistry. Branding, social links and social (bonus) tasks go into metadataURI as a
// data: JSON URI that /c/[id] reads. Only the owner and allowlisted creators can create; everyone else sends a prefilled GitHub request.
const abi = parseAbi([
  "function setCreator(address creator, bool allowed)",
  "function createCampaign(string name, string metadataURI, uint64 startTime, uint64 endTime) returns (uint256)",
  "function addTask(uint256 campaignId, uint8 taskType, address target, uint256 amount, uint32 points, string label) returns (uint256)",
]);
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
// Every task type is one QuestRegistry already verifies on-chain.
const TYPES = [
  { v: 4, k: "CONTRACT_CALL", ic: "code", add: "Use our app", label: "Use our app: a real tx to our contract", needsTarget: true, amount: false, card: (t) => `A real transaction to ${isAddress(t.target) ? short(t.target) : "your contract"}${t.method ? ` · ${t.method.split("(")[0]}()` : ""} · value 0` },
  { v: 2, k: "HOLD_EXTERNAL_NFT", ic: "gem", add: "Hold our NFT", label: "Hold our NFT", needsTarget: true, amount: true, card: (t) => `Hold at least ${t.amount || 1} NFT from ${isAddress(t.target) ? short(t.target) : "your collection"}` },
  { v: 3, k: "HOLD_TOKEN", ic: "coin", add: "Hold our token", label: "Hold our token (min amount, smallest unit)", needsTarget: true, amount: true, card: (t) => `Hold at least ${t.amount || 0} (smallest unit) of ${isAddress(t.target) ? short(t.target) : "your token"}` },
  { v: 0, k: "CHECKIN_STREAK", ic: "flame", add: "Check-in streak", label: "Daily check-in streak (days)", needsTarget: false, amount: true, card: (t) => Number(t.amount || 1) === 1 ? <>Check in on ZeroBots once</> : <>Check in on ZeroBots <span data-no-i18n>{t.amount}</span> days in a row</> },
  { v: 1, k: "HOLD_PASS", ic: "shield", add: "Hold a Human Pass", label: "Hold a ZeroBots Human Pass", needsTarget: false, amount: false, card: () => "Hold a ZeroBots Human Pass (needs an Agent ID)" },
];
const ty = (t) => TYPES.find((x) => x.v === Number(t.type)) || TYPES[0];
const sk = (k) => SOCIAL_KINDS.find((x) => x.k === k) || SOCIAL_KINDS.find((x) => x.k === "link");
const STEPS = [["Basics", "Name and links"], ["Tasks", "What players do"], ["Reward", "Who joins, reward, dates"], ["Review", "Check and send"]];
// Who can join: level 1 is enforced on-chain for every campaign; level 2 adds a HumanScore floor shown to players and applied
// in the CSV export (the contract does not check it); level 3 also adds a check-in streak task, which the contract verifies.
const LEVELS = [
  { v: 1, t: "Agent ID holders", d: "Every player holds a Binance Agent ID. Always on, checked on-chain.", tag: "Default" },
  { v: 2, t: "+ HumanScore 20+", d: "Shown to players and applied in your CSV export. Not checked by the contract." },
  { v: 3, t: "+ 3-day check-in streak", d: "Adds a 3-day check-in streak task, verified on-chain." },
];
const REWARDS = [
  { k: "badge", t: "Badge", d: "Finishers claim a soulbound badge on-chain.", tag: "Default" },
  { k: "leaderboard", t: "Leaderboard", d: "Rank players by points on your campaign page." },
  { k: "draw", t: "Prize draw", d: "Off-chain: you draw and send prizes yourself. ZeroBots holds no prizes." },
  { k: "csv", t: "Airdrop list (CSV)", d: "Download the finishers' wallets and send your own airdrop." },
];
const MIN_SCORE = 20;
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
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5",
  shield: "M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z",
  gift: "M4 10h16v10H4zM2 7h20v3H2zM12 7v13M12 7s-1-4-4-4-2 4 4 4zm0 0s1-4 4-4 2 4-4 4z",
  check: "M5 12l5 5 9-10",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z",
  x: "M4 4l16 16M20 4L4 20",
  tg: "M21 4L3 11l6 2 2 6 3-4 5 4 2-15zM9 13l8-6",
  discord: "M7 7c3-1 7-1 10 0l2 9c-2 2-4 2-5 2l-1-2M10 16l-1 2c-1 0-3 0-5-2l2-9M9 12h.01M15 12h.01",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  youtube: "M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z",
  repost: "M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4",
  heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",
};
const TIC = { onboarding: "rocket", swap: "swap", mint: "gem", stake: "coin", lp: "drop", hold: "coin", streak: "flame", journey: "route", contract: "code", dex: "swap", nft: "gem", game: "play", meme: "flame", launchpad: "rocket", agent: "bot" };
export const Ic = ({ k, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IC[k] || IC.link} /></svg>;
const ZERO = "0x0000000000000000000000000000000000000000";
const blank = (type = 4) => ({ type, target: "", method: "", amount: type === 0 ? "3" : type === 2 ? "1" : "0", points: "20", label: "" });
const https = (u) => !u || /^https:\/\/\S+$/.test(u);
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const mono = (s) => (s || "").replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "ZB";
const LINKS = [["website", "Website", "globe", "https://yourproject.xyz"], ["x", "X", "x", "https://x.com/yourproject"], ["telegram", "Telegram", "tg", "https://t.me/yourgroup"], ["discord", "Discord", "discord", "https://discord.gg/…"]];
// which step a field error belongs to
const stepOf = (k) => (/^(project|name|website|x|telegram|discord|other|logo|cover)$/.test(k) ? 0 : /^[ts]\d/.test(k) || k === "tasks" ? 1 : 2);
const toDate = (v) => (v ? Date.parse(v) : NaN);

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
  const links = [...LINKS.map(([k, l, ic]) => [p[k], l, ic]), [p.other, "Link", "link"]].filter(([u]) => u && https(u.trim()));
  return (
    <div className="cb-prev" aria-label="Campaign preview">
      <CampaignCover name={p.name || (p.project ? `${p.project} campaign` : "Your campaign")} project={p.project || "Your project"} cover={p.cover && https(p.cover) ? p.cover : null} logo={p.logo && https(p.logo) ? p.logo : null} accent={p.accent} />
      <div className="cb-ph">
        {p.logo && https(p.logo) ? <span className="cp-logo" style={{ width: 56, height: 56 }}><img src={p.logo} alt="" width="56" height="56" /></span>
          : <span className="cp-logo mono" style={{ width: 56, height: 56, "--c": p.accent }}><b data-no-i18n>{mono(p.project || p.name)}</b></span>}
        <div><b className="cb-pn" data-no-i18n>{p.name || p.project || "Your campaign"}</b><span className="dim xs" data-no-i18n>{p.project || "Your project"}</span></div>
      </div>
      {links.length > 0 && <div className="cb-soc">{links.map(([, l, ic]) => <span key={l} title={l} aria-label={l}><Ic k={ic} s={15} /></span>)}</div>}
      {p.description?.trim() && <p className="mute xs cb-pd" data-no-i18n>{p.description}</p>}
      <ol className="cb-tasks">{tasks.map((t, i) => (
        <li key={i}><i data-no-i18n>{i + 1}</i><div><b data-no-i18n>{t.label || "What the player does"}</b><span className="dim xs">{ty(t).card(t)}</span></div><em data-no-i18n>+{t.points || 0}</em></li>))}
      </ol>
      {bonus.length > 0 && <div className="cb-bon"><span className="cb-amb">Bonus · not verified · 0 points</span>
        <ol className="cb-tasks">{bonus.map((b, i) => (
          <li key={i} className="cb-bt"><i><Ic k={sk(b.kind).ic} s={14} /></i><div><b data-no-i18n>{b.label || sk(b.kind).label}</b>{b.kind === "tg" && <span className="dim xs">Checked by the ZeroBots bot</span>}</div><em>0</em></li>))}
        </ol></div>}
      {p.reward?.trim() && <div className="cb-rw"><span className="dim xs">Reward from {p.project || "the project"}, sent by them</span><b data-no-i18n>{p.reward}</b></div>}
      <p className="dim xs">{p.level >= 2 ? <>Agent ID holders with HumanScore <span data-no-i18n>{MIN_SCORE}</span>+ can finish</> : "Only Binance Agent ID holders can finish"} · {REWARDS.find((r) => r.k === (p.rewardKind || "badge")).t}</p>
    </div>);
}

export default function CreateClient() {
  const [step, setStep] = useState(-1); // -1 = pick a template first
  const [p, setP] = useState({ project: "", name: "", description: "", website: "", x: "", telegram: "", discord: "", other: "", logo: "", cover: "", accent: "#C6FF3D", start: "", end: "", hub: false, level: 1, rewardKind: "badge", reward: "", unlisted: false });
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
  const [tried, setTried] = useState([false, false, false, false]); // show a step's field errors once Next was pressed on it
  const [agree, setAgree] = useState(false);
  const [dragI, setDragI] = useState(null);
  const [openT, setOpenT] = useState(0); // which on-chain task card shows its settings
  useEffect(() => { fetch("/api/creator").then((r) => r.json()).then(setInfo).catch(() => {}); }, []);
  const logoChk = useImg(p.logo.trim(), "logo"), coverChk = useImg(p.cover.trim(), "cover");

  const f = (k) => ({ value: p[k] ?? "", onChange: (e) => setP((o) => ({ ...o, [k]: e.target.value })) });
  const set = (i, k, v) => setTasks((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const moveT = (i, j) => setTasks((t) => { if (j < 0 || j >= t.length) return t; const n = [...t]; const [x] = n.splice(i, 1); n.splice(j, 0, x); return n; });
  const moveB = (i, j) => setBonus((t) => { if (j < 0 || j >= t.length) return t; const n = [...t]; const [x] = n.splice(i, 1); n.splice(j, 0, x); return n; });
  const setB = (i, k, v) => setBonus((b) => b.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const pts = (i, d) => setTasks((t) => t.map((x, j) => (j === i ? { ...x, points: String(Math.min(100, Math.max(1, (Number(x.points) || 0) + d))) } : x)));
  const scrollForm = () => setTimeout(() => document.getElementById("cb-form")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  const use = (t) => { setChosen(t.id); setTasks(t.tasks.map((x) => ({ ...blank(Number(x.type ?? 4)), ...x }))); if (t.name && !p.name) setP((o) => ({ ...o, name: t.name })); setStep(0); scrollForm(); };
  const load = (d) => {
    // older drafts and /api/draft give "days" (run length): turn it into an end date
    const end = d.p && !d.p.end && Number(d.p.days) > 0 ? new Date(Date.now() + Number(d.p.days) * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : d.p?.end || "";
    if (d.p) setP((o) => ({ ...o, ...d.p, end, rewardKind: d.p.rewardKind || "badge", level: [1, 2, 3].includes(d.p.level) ? d.p.level : 1 }));
    if (Array.isArray(d.tasks) && d.tasks.length) setTasks(d.tasks.slice(0, 10).map((x) => ({ ...blank(), ...x })));
    if (Array.isArray(d.bonus)) setBonus(d.bonus.slice(0, 8).map((b) => ({ kind: b.kind || "link", label: b.label || "", url: b.url || "" })));
    setStep(Number.isInteger(d.step) ? Math.min(Math.max(d.step, 0), 3) : 0); scrollForm();
  };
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
  useEffect(() => { if (p.level === 3 && !tasks.some((t) => Number(t.type) === 0)) setTasks((t) => [...t, { ...blank(0), label: "3-day check-in streak" }].slice(0, 10)); }, [p.level]); // eslint-disable-line react-hooks/exhaustive-deps
  const shareLink = () => `${location.origin}/create#d=${pack({ p: { ...p, start: "", end: "" }, tasks, bonus })}`;
  const copyLink = () => copyClip(shareLink()).then((y) => setMsg(y ? "Preview link copied ✓ Anyone with it sees this draft" : "Copy blocked"));

  // Field errors, keyed by field: shown under the field once Next was pressed on its step.
  const E = useMemo(() => {
    const e = {};
    if (!p.project.trim()) e.project = "Write your project name.";
    LINKS.forEach(([k, l]) => { const v = (p[k] || "").trim(); if (v && !LINK_RULES[k].test(v)) e[k] = `${l}: ${LINK_RULES[k].hint}`; });
    if (!https((p.other || "").trim())) e.other = "Links must start with https://";
    if (!https(p.logo.trim())) e.logo = "Image links must start with https://";
    if (!https(p.cover.trim())) e.cover = "Image links must start with https://";
    if (!tasks.length) e.tasks = "Add at least one on-chain task.";
    tasks.forEach((t, i) => {
      if (!t.label.trim()) e[`t${i}label`] = "Write what the player does.";
      if (ty(t).needsTarget && !isAddress(t.target)) e[`t${i}target`] = "Paste the contract address (0x…, 42 characters).";
      if (ty(t).amount && !/^\d+$/.test(t.amount)) e[`t${i}amount`] = "A whole number.";
      if (!/^\d+$/.test(t.points) || Number(t.points) < 1 || Number(t.points) > 100) e[`t${i}points`] = "Points from 1 to 100.";
    });
    bonus.forEach((b, i) => { const v = (b.url || "").trim(); if (!v) e[`s${i}url`] = "Paste the link."; else if (!socialOk(b.kind, v)) e[`s${i}url`] = sk(b.kind).hint; });
    const s = toDate(p.start), en = toDate(p.end);
    if (p.start && Number.isNaN(s)) e.start = "Pick a valid start date.";
    if (p.end && Number.isNaN(en)) e.end = "Pick a valid end date.";
    else if (p.end && en <= (Number.isNaN(s) ? Date.now() : Math.max(s, Date.now()))) e.end = "The end must be after the start (and in the future).";
    return e;
  }, [p, tasks, bonus]);
  const bad = (i) => Object.keys(E).filter((k) => stepOf(k) === i);
  const Err = ({ k }) => (tried[stepOf(k)] && E[k] ? <span className="cr-ferr" role="alert">{E[k]}</span> : null);
  // Next / tab click: forward only when every step before the target is valid; else open the first bad step with its errors.
  const go = (n) => {
    if (n <= step) { setStep(n); return; }
    for (let i = 0; i < n; i++) if (bad(i).length) {
      setTried((t) => t.map((x, j) => (j <= i ? true : x))); setStep(i);
      setTimeout(() => document.querySelector(".cr-ferr")?.closest("label,.cr-task,.cr-sb")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      return;
    }
    setStep(n); scrollForm();
  };
  const allOk = Object.keys(E).length === 0;
  const name = (p.name.trim() || `${p.project.trim()} campaign`).slice(0, 48);

  const meta = useMemo(() => {
    const m = { v: 1, project: p.project.trim(), description: p.description.trim().slice(0, 280), logo: p.logo.trim(), cover: p.cover.trim(), accent: p.accent,
      website: p.website.trim(), x: p.x.trim(), telegram: p.telegram.trim(), discord: p.discord.trim(), other: (p.other || "").trim(), methods: tasks.map((t) => t.method?.trim() || ""),
      level: p.level > 1 ? p.level : "", minScore: p.level >= 2 ? MIN_SCORE : "", rewardKind: p.rewardKind !== "badge" ? p.rewardKind : "", reward: p.reward.trim().slice(0, 140), unlisted: p.unlisted || "",
      bonus: bonus.filter((b) => b.url.trim()).map((b) => ({ kind: b.kind, label: (b.label.trim() || sk(b.kind).label).slice(0, 40), url: b.url.trim() })) };
    Object.keys(m).forEach((k) => (m[k] === "" || (Array.isArray(m[k]) && !m[k].some(Boolean))) && delete m[k]);
    return m;
  }, [p, tasks, bonus]);
  const metaURI = `data:application/json;base64,${b64(JSON.stringify(meta))}`;

  const id = info?.nextCampaignId;
  const txs = useMemo(() => {
    if (!allOk || id == null) return [];
    const now = Math.floor(Date.now() / 1000), start = p.start ? Math.max(now, Math.floor(toDate(p.start) / 1000)) : now;
    const end = p.end ? Math.floor(toDate(p.end) / 1000) : 0;
    return [
      { what: `Create campaign "${name}" (it will be #${id})`, data: encodeFunctionData({ abi, functionName: "createCampaign", args: [name, metaURI, BigInt(start), BigInt(end)] }) },
      ...tasks.map((t, i) => ({ what: `Add task ${i + 1}: ${t.label.trim()} (+${t.points} points)`, data: encodeFunctionData({ abi, functionName: "addTask", args: [BigInt(id), Number(t.type), ty(t).needsTarget ? t.target : ZERO, BigInt(ty(t).amount ? t.amount || "0" : "0"), Number(t.points), t.label.trim()] }) })),
    ];
  }, [allOk, id, p, tasks, metaURI, name]);
  const nTx = 1 + tasks.length;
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
    if (busy) return;
    setBusy(true);
    try { for (const [i, t] of txs.entries()) { setMsg(`Approve step ${i + 1} of ${txs.length} in your wallet…`); await sendTx(me, { to: ADDR.registry, data: t.data }); } setMsg(`All sent ✓ Your campaign page: zerobots.network/c/${id}`); try { localStorage.removeItem(DRAFT); } catch {} }
    catch (e) { setMsg(e?.message?.slice(0, 140) || "Cancelled"); } finally { setBusy(false); }
  };
  const linksTxt = [p.website, p.x, p.telegram, p.discord, p.other].map((x) => (x || "").trim()).filter(Boolean).join(" · ");
  // shortcut: GitHub accepts issue links up to about 8k characters, so the body is cut at 7000; the dev section has the full calldata.
  const issue = `https://github.com/zero-bots/zerobots/issues/new?${new URLSearchParams({
    title: `Campaign request: ${p.project.trim() || "my project"}`,
    labels: "campaign",
    body: [
      `**Project:** ${p.project.trim()}`, `**Campaign:** ${name}`, `**Links:** ${linksTxt}`,
      `**Creator wallet:** ${me || "0x… (connect on /create to fill this in)"}`, "", "**Tasks:**",
      ...tasks.map((t, i) => `${i + 1}. ${t.label || "…"} — ${ty(t).k}${t.target ? `, contract \`${t.target}\`` : ""}${t.method ? `, method \`${t.method}\`` : ""}, +${t.points} points`),
      ...(meta.bonus ? ["", "**Social tasks (bonus, not verified):** " + meta.bonus.map((b) => `${b.label} ${b.url}`).join(" · ")] : []),
      ...(p.hub ? ["", "**Daily Hub:** please review our daily function for the Daily Hub (gas-only, value 0, no approvals)."] : []),
      "", `**Calldata (to QuestRegistry \`${ADDR.registry}\`, value 0):**`,
      grant ? `- owner: setCreator(${me}, true) → \`${grant}\`` : "- owner: setCreator(<creator wallet>, true)",
      ...txs.map((t, i) => `- ${i + 1}. ${t.what} → \`${t.data}\``),
      "", "I understand ZeroBots points are not tokens and the contracts are not audited.",
    ].join("\n").slice(0, 7000),
  })}`;
  // Tell the ZeroBots team (Telegram, if set up) that a request is on its way; the GitHub issue is the record.
  const ping = () => { fetch("/api/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ project: p.project.trim(), name, wallet: me || "", links: linksTxt, tasks: tasks.length, social: bonus.length }) }).catch(() => {}); };
  const list = by === "goal" ? GOALS.filter((t) => t.id !== "contract") : KINDS; // "Use my contract" = Start from scratch
  const card = (t) => (
    <button type="button" key={t.id} className={`cr-tc${chosen === t.id ? " on" : ""}`} aria-pressed={chosen === t.id} onClick={() => use(t)}>
      <span className="cr-ti"><Ic k={TIC[t.id] || "doc"} s={18} /></span>
      <span className="cr-tt"><b>{t.title}</b><span>{t.sub}</span></span>
    </button>);
  const addTask = (type) => { setTasks((t) => [...t, { ...blank(type), label: type === 1 ? "Hold a ZeroBots Human Pass" : type === 0 ? "3-day check-in streak" : "" }].slice(0, 10)); setOpenT(tasks.length); };
  const addSocial = (k) => setBonus((b) => [...b, { kind: k, label: "", url: k === "x" && p.x ? p.x : k === "tg" && p.telegram ? p.telegram : k === "discord" && p.discord ? p.discord : "" }].slice(0, 8));
  const summary = [
    [0, "Project", <>{p.project || "—"}{linksTxt && <span className="dim xs"> · {linksTxt.split(" · ").length} link(s)</span>}</>],
    [0, "Campaign name", name],
    [1, "On-chain tasks", <>{tasks.length} · <span data-no-i18n>{tasks.reduce((s, t) => s + (Number(t.points) || 0), 0)}</span> points</>],
    [1, "Social tasks", bonus.length ? `${bonus.length} (bonus, 0 points)` : "None"],
    [2, "Who can join", LEVELS.find((l) => l.v === p.level).t],
    [2, "Reward", REWARDS.find((r) => r.k === p.rewardKind).t + (p.reward.trim() ? ` · ${p.reward.trim()}` : "")],
    [2, "Dates", `${p.start ? new Date(p.start).toLocaleString() : "Starts when sent"} → ${p.end ? new Date(p.end).toLocaleString() : "no end date"}`],
  ];

  return (
    <main className="wrap ag cr cr2 cr3">
      <div className="cr-hero">
        <div className="cr-h1"><h1>Create a campaign</h1>{step >= 0 && <span className="dim xs cr-saved"><Ic k="check" s={14} /> Draft saved automatically</span>}</div>
        <p className="mute">Quests only real Binance Agent ID holders can finish. Ready in about 2 minutes.</p>
        <ul className="cr-chips" aria-label="Pricing"><li>Free</li><li>No fees, no token</li><li>Players pay their own gas</li></ul>
      </div>

      <section className="cr-start" aria-labelledby="cr-sp">
        <div className="cr-sh">
          <h2 id="cr-sp">Pick a goal</h2>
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
          <button type="button" className={`cr-tc scratch${chosen === "scratch" ? " on" : ""}`} aria-pressed={chosen === "scratch"} onClick={() => { setChosen("scratch"); setStep(0); scrollForm(); }}>
            <span className="cr-ti"><Ic k="plus" s={18} /></span><span className="cr-tt"><b>Start from scratch</b><span>Add every task yourself</span></span>
          </button>
        </div>
      </section>

      {step >= 0 && <div className="cr-grid" id="cb-form">
        <section className="ep">
          <nav className="cr-prog" aria-label="Steps">{STEPS.map(([s, sub], i) => {
            const st = i === step ? "now" : i < step && !bad(i).length ? "done" : "later";
            return <button type="button" key={s} className={st} aria-current={i === step ? "step" : undefined} onClick={() => go(i)}>
              <i aria-hidden="true" /><b>{st === "done" && <Ic k="check" s={13} />}<span data-no-i18n>{i + 1}.</span> {s}</b><span>{sub}</span></button>;
          })}</nav>

          {step === 0 && <>
            <div className="cr-sh2"><h2>Tell players who you are</h2><p className="mute xs">Only the project name is needed. Links show as icons on your campaign page.</p></div>
            <label><span className="cr-lab">Project name <span className="cr-req">required</span></span><input className="inp" {...f("project")} maxLength={40} placeholder="PancakeSwap" aria-invalid={!!(tried[0] && E.project)} /><Err k="project" /></label>
            <label><span className="cr-lab">Campaign name <span className="dim xs">optional</span></span><input className="inp" {...f("name")} maxLength={48} placeholder={p.project ? `${p.project} campaign` : "PancakeSwap: first swap"} /></label>
            <label><span className="cr-lab">Short description <span className="dim xs">optional</span></span><textarea className="inp cb-ta" {...f("description")} maxLength={280} placeholder="What players do and why it matters." /></label>
            <div className="cr-links">{LINKS.map(([k, l, ic, ph]) => (
              <label key={k} className="cr-lnk"><span className="cr-lt"><Ic k={ic} s={16} /></span><span className="cr-lw">{l}<input className="inp" {...f(k)} placeholder={ph} inputMode="url" aria-invalid={!!(tried[0] && E[k])} /><Err k={k} /></span></label>))}
            </div>
            <label className="cr-lnk"><span className="cr-lt"><Ic k="link" s={16} /></span><span className="cr-lw"><span className="cr-lab">Other link <span className="dim xs">optional</span></span><input className="inp" {...f("other")} placeholder="https://docs.yourproject.xyz" inputMode="url" /><Err k="other" /></span></label>
            <div className="cr-imgs">
              <label className="cr-drop sq">{p.logo && https(p.logo) && logoChk === "ok" ? <img src={p.logo} alt="" /> : <Ic k="image" s={22} />}<b>Logo 1:1</b><span className="dim xs">Image link, at least 256x256</span>
                <input className="inp" {...f("logo")} placeholder="https://…/logo.png" inputMode="url" /><Err k="logo" />
                {logoChk && logoChk !== "ok" && <span className="xs cb-warn">{logoChk}</span>}</label>
              <label className="cr-drop wide">{p.cover && https(p.cover) && coverChk === "ok" ? <img src={p.cover} alt="" /> : <Ic k="image" s={22} />}<b>Cover 3:1</b><span className="dim xs">Image link, best 1500x500</span>
                <input className="inp" {...f("cover")} placeholder="https://…/cover.png" inputMode="url" /><Err k="cover" />
                {coverChk && coverChk !== "ok" && <span className="xs cb-warn">{coverChk}</span>}</label>
            </div>
            <label className="cr-col">Accent colour<input type="color" className="inp cb-col" {...f("accent")} /></label>
          </>}

          {step === 1 && <>
            <div className="cr-sb"><div className="cr-sbh"><h2>On-chain tasks</h2><span className="cr-tag ok">Verified on-chain</span></div>
              <p className="mute xs">Players earn points only here. The contract checks every task itself.</p>
              {tried[1] && E.tasks && <span className="cr-ferr" role="alert">{E.tasks}</span>}
              {tasks.map((t, i) => (
                <div key={i} className={`cr-task cr-tk${openT === i ? " open" : ""}${dragI === i ? " drag" : ""}`}
                  onDragOver={(e) => { if (dragI != null) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); if (dragI != null) { moveT(dragI, i); setOpenT(i); } setDragI(null); }}>
                  <div className="cr-tkh">
                    <span className="cr-grip" draggable onDragStart={(e) => { setDragI(i); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setDragI(null)} title="Drag to reorder" aria-hidden="true"><Ic k="grip" s={16} /></span>
                    <span className="cr-tki"><Ic k={ty(t).ic} s={18} /></span>
                    <button type="button" className="cr-tkt" aria-expanded={openT === i} onClick={() => setOpenT(openT === i ? -1 : i)}>
                      <b data-no-i18n>{t.label || `Task ${i + 1}`}</b><span className="dim xs">{ty(t).card(t)}</span></button>
                    <span className="cr-step" role="group" aria-label={`Points for task ${i + 1}`}>
                      <button type="button" aria-label="Fewer points" onClick={() => pts(i, -5)}><Ic k="minus" s={14} /></button>
                      <input inputMode="numeric" value={t.points} onChange={(e) => set(i, "points", e.target.value.trim())} aria-label={`Points for task ${i + 1}`} />
                      <button type="button" aria-label="More points" onClick={() => pts(i, 5)}><Ic k="plus" s={14} /></button></span>
                    <span className="cb-tbtn">
                      <button type="button" aria-label={`Move task ${i + 1} up`} disabled={!i} onClick={() => moveT(i, i - 1)}><Ic k="up" s={14} /></button>
                      <button type="button" aria-label={`Move task ${i + 1} down`} disabled={i === tasks.length - 1} onClick={() => moveT(i, i + 1)}><Ic k="down" s={14} /></button>
                      {tasks.length > 1 && <button type="button" aria-label={`Remove task ${i + 1}`} onClick={() => setTasks((x) => x.filter((_, j) => j !== i))}><Ic k="close" s={14} /></button>}
                    </span>
                  </div>
                  <Err k={`t${i}points`} />
                  {(openT === i || (tried[1] && Object.keys(E).some((k) => k.startsWith(`t${i}`)))) && <div className="cr-tkb">
                    <label>What the player does<input className="inp" value={t.label} onChange={(e) => set(i, "label", e.target.value)} maxLength={60} placeholder="Make your first swap" /><Err k={`t${i}label`} /></label>
                    <label>How we check it<select className="inp" value={t.type} onChange={(e) => set(i, "type", e.target.value)}>{TYPES.map((x) => <option key={x.v} value={x.v}>{x.label}</option>)}</select></label>
                    {ty(t).needsTarget && <label>{Number(t.type) === 4 ? "Your contract address (verified on BscScan)" : Number(t.type) === 2 ? "NFT collection address" : "Token address"}<input className="inp mono" value={t.target} onChange={(e) => set(i, "target", e.target.value.trim())} placeholder="0x…" /><Err k={`t${i}target`} /></label>}
                    {Number(t.type) === 4 && <MethodField t={t} onChange={(v) => set(i, "method", v)} />}
                    {ty(t).amount && <label>{Number(t.type) === 0 ? "Days in a row" : "Minimum amount"}<input className="inp" inputMode="numeric" value={t.amount} onChange={(e) => set(i, "amount", e.target.value.trim())} /><Err k={`t${i}amount`} /></label>}
                  </div>}
                </div>))}
              {tasks.length < 10 && <div className="cr-addrow"><span><Ic k="plus" s={16} /> Add on-chain task</span>
                <div>{TYPES.map((x) => <button type="button" key={x.v} onClick={() => addTask(x.v)}><Ic k={x.ic} s={14} /> {x.add}</button>)}</div></div>}
            </div>

            <div className="cr-sb"><div className="cr-sbh"><h2>Social tasks</h2><span className="cr-tag amb">Bonus · not verified · 0 points</span></div>
              <p className="mute xs">Shown apart from the tasks. They never count toward points, the badge or HumanScore. Join Telegram is checked by our bot.</p>
              <div className="cr-chipsadd" role="group" aria-label="Add a social task">{SOCIAL_KINDS.map((x) => (
                <button type="button" key={x.k} disabled={bonus.length >= 8} onClick={() => addSocial(x.k)}><Ic k={x.ic} s={14} /> {x.label}{x.k === "tg" && <em>bot-checked</em>}</button>))}</div>
              {bonus.map((b, i) => (
                <div key={i} className="cr-task cr-sr">
                  <span className="cr-tki"><Ic k={sk(b.kind).ic} s={16} /></span>
                  <label className="cr-srw"><span>{sk(b.kind).label}{b.kind === "tg" && <span className="dim xs"> · add @zero_bots_bot to the group as admin so it can check members</span>}</span>
                    <input className="inp" value={b.url} onChange={(e) => setB(i, "url", e.target.value.trim())} placeholder={sk(b.kind).ph} inputMode="url" aria-invalid={!!(tried[1] && E[`s${i}url`])} /><Err k={`s${i}url`} /></label>
                  <span className="cb-tbtn">
                    <button type="button" aria-label={`Move social task ${i + 1} up`} disabled={!i} onClick={() => moveB(i, i - 1)}><Ic k="up" s={14} /></button>
                    <button type="button" aria-label={`Move social task ${i + 1} down`} disabled={i === bonus.length - 1} onClick={() => moveB(i, i + 1)}><Ic k="down" s={14} /></button>
                    <button type="button" aria-label={`Remove social task ${i + 1}`} onClick={() => setBonus((x) => x.filter((_, j) => j !== i))}><Ic k="close" s={14} /></button>
                  </span>
                </div>))}
            </div>
          </>}

          {step === 2 && <>
            <fieldset className="cr-rc"><legend>Who can join</legend>
              {LEVELS.map((l) => <label key={l.v} className={p.level === l.v ? "on" : ""}><input type="radio" name="lv" checked={p.level === l.v} onChange={() => setP((o) => ({ ...o, level: l.v }))} />
                <span><b>{l.t}{l.tag && <em>{l.tag}</em>}</b><span className="dim xs">{l.d}</span></span></label>)}
            </fieldset>
            <fieldset className="cr-rc four"><legend>Reward</legend>
              {REWARDS.map((r) => <label key={r.k} className={p.rewardKind === r.k ? "on" : ""}><input type="radio" name="rw" checked={p.rewardKind === r.k} onChange={() => setP((o) => ({ ...o, rewardKind: r.k }))} />
                <span><b>{r.t}{r.tag && <em>{r.tag}</em>}</b><span className="dim xs">{r.d}</span></span></label>)}
            </fieldset>
            <label><span className="cr-lab">Reward note <span className="dim xs">optional, sent by your project</span></span><input className="inp" {...f("reward")} maxLength={140} placeholder="Top 100 by points get our allowlist" /></label>
            <div className="cr-two">
              <label><span className="cr-lab">Start <span className="dim xs">empty = when sent</span></span><input type="datetime-local" className="inp" {...f("start")} /><Err k="start" /></label>
              <label><span className="cr-lab">End <span className="dim xs">empty = no end</span></span><input type="datetime-local" className="inp" {...f("end")} /><Err k="end" /></label>
            </div>
            <label className="cr-tog"><span><b>Show in Daily Hub</b><span className="dim xs">Ask ZeroBots to list your daily function (reviewed first: verified source, value 0, no approvals)</span></span>
              <input type="checkbox" role="switch" checked={p.hub} onChange={(e) => setP((o) => ({ ...o, hub: e.target.checked }))} /></label>
            <label className="cr-tog"><span><b>Unlisted</b><span className="dim xs">Only people with the link see it</span></span>
              <input type="checkbox" role="switch" checked={p.unlisted} onChange={(e) => setP((o) => ({ ...o, unlisted: e.target.checked }))} /></label>
          </>}

          {step === 3 && <>
            {!allOk && <p className="cr-ferr" role="alert">Something is missing. <button type="button" className="linkb xs" onClick={() => go(3)}>Show me</button></p>}
            <dl className="cr-sum">{summary.map(([s, k, v]) => (
              <div key={k}><dt>{k}</dt><dd data-no-i18n>{v}</dd><button type="button" className="linkb xs" onClick={() => setStep(s)} aria-label={`Edit ${k}`}>Edit</button></div>))}
            </dl>
            <h3 className="cr-h3">What happens next</h3>
            <ol className="cr-next">
              <li className={allowed ? "ok" : ""}><i>{allowed ? <Ic k="check" s={14} /> : "1"}</i><b>Request access</b><span className="dim xs">Your wallet must hold an Agent ID</span></li>
              <li className={allowed ? "ok" : ""}><i>{allowed ? <Ic k="check" s={14} /> : "2"}</i><b>We approve</b><span className="dim xs">ZeroBots allows your wallet on-chain</span></li>
              <li><i>3</i><b>Send and go live</b><span className="dim xs"><span data-no-i18n>{nTx}</span> on-chain transactions from your wallet, value 0, gas only</span></li>
            </ol>
            <label className="cb-chk"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I understand: points are not tokens, the contracts are not audited, and my project sends any reward itself (ZeroBots holds no prizes).</span></label>
            <div className="cr-btns">
              <button type="button" className="btn ghost" disabled={!txs.length || !agree} onClick={copy}>Copy for Binance AI Pro</button>
              {allowed ? <button type="button" className="btn" disabled={!txs.length || busy || !agree} onClick={send}>{busy ? "Sending…" : `Send ${nTx} transactions`}</button>
                : me && info?.hasAgentId === false ? <a className="btn" href="/#how">How to get an Agent ID</a>
                : <a className={`btn${agree && allOk ? "" : " off"}`} aria-disabled={!agree || !allOk} href={agree && allOk ? issue : undefined} target="_blank" rel="noreferrer" onClick={(e) => { if (!agree || !allOk) e.preventDefault(); else ping(); }}>Request access</a>}
            </div>
            {!me && <button type="button" className="linkb xs" onClick={check}>Already a creator? Connect wallet</button>}
            {me && allowed === false && info?.hasAgentId === false && <p className="xs" style={{ color: "var(--coral)" }}>Only wallets that hold a Binance Agent ID can ask to run a campaign, so every creator is a real, accountable person. {short(me)} has none yet.</p>}
            {me && allowed === false && info?.hasAgentId !== false && <p className="xs mute">{short(me)} is not a creator yet. Send the request: the ZeroBots team reviews it and approves your wallet on-chain (setCreator), then you send.</p>}
            {msg && <p className="cr-msg" role="status">{msg}</p>}
            <p className="dim xs">To: QuestRegistry <code>{short(ADDR.registry)}</code> · Value 0 · Gas only. {id != null && `Your campaign page: zerobots.network/c/${id}`}</p>
            <WherePaste compact />
            <div className="cr-lk"><button type="button" className="linkb xs" onClick={copyLink}>Copy a preview link of this draft</button>
            <a className="linkb xs" href="/from-galxe">Moving from Galxe? →</a></div>
            {prompt && <details className="fold"><summary>Show the message</summary><pre className="cr-pre">{prompt}</pre></details>}
            <details className="fold"><summary>For developers</summary>
              <p className="dim xs">metadataURI JSON (read by zerobots.network/c/{id ?? "N"}):</p><pre className="cr-pre">{JSON.stringify(meta, null, 2)}</pre>
              {grant && <><p className="dim xs">Owner approves the creator: setCreator({short(me)}, true)</p><pre className="cr-pre">{grant}</pre></>}
              {txs.map((t, i) => <div key={i}><p className="dim xs">{i + 1}. {t.what}</p><pre className="cr-pre">{t.data}</pre></div>)}
            </details>
          </>}

          <div className="cb-nav">
            <button type="button" className="btn ghost sm" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
            {step < 3 && <button type="button" className="btn" onClick={() => go(step + 1)}>Next: {STEPS[step + 1][0]} →</button>}
          </div>
        </section>

        <section className="cr-out"><span className="dim xs">Live preview</span><Preview p={p} tasks={tasks} bonus={bonus} /></section>
      </div>}
    </main>
  );
}
