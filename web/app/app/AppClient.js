"use client";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Effort from "../../components/Effort";
import Term from "../../components/Term";
import { AiErrorLink } from "../../components/Helper";
import Link from "next/link";
import Robot from "../../components/Robot";
import Logo from "../../components/Logo";
import { TabIcon } from "../../components/tabIcons";
import Social from "../../components/Social";
import ProfileCard, { PassStrip } from "../../components/ProfileCard";
import TodayCard, { nextStep, Chev } from "../../components/TodayCard";
import R1Avatar from "../../components/R1Avatar";
import ShareScreen from "../../components/ShareScreen";
import ThemeToggle from "../../components/ThemeToggle";
import { InstallButton, InstallBanner, useInstall, markAction } from "../../components/InstallApp";
import { AiCopyBlock, VerifyWalletCard, parseLoginLink, verifyLogin, saveOwn, ownTok, walletAgentName } from "../../components/AiSignIn";
import DailyHub from "../../components/DailyHub";
import NewToday from "../../components/NewToday";
import WherePaste from "../../components/WherePaste";
import Sheet from "../../components/Sheet";
import Drawer from "../../components/Drawer";
import LangPicker from "../../components/Lang";
import { copy, selectText } from "../../lib/copy";
import Perks from "../../components/Perks";
import CleanWallet from "../../components/CleanWallet";
import { stepsMessage } from "../../lib/contracts";
import { installed } from "../../lib/inapp";
import PasteField, { pickTx, pickAddr } from "../../components/PasteField";
import { PasteRow, ChevronRow, QuickField } from "../../components/QuickPaste";
import { ALL, AI_DISCLAIMER, RISK, NO_VALUE } from "../../lib/legal";
// Required notes as a one-line toggle, full text inside (owner 2026-12-09: the 7-line disclaimer dominated the cards).
// Points rule: every app view that shows points or badges ends with this line (the installed app hides the site footer).
const NoValue = () => <p className="znv">{NO_VALUE}</p>;
const Notes = ({ text = ALL, className = "" }) => <><NoValue /><details className={`znotes ${className}`}><summary>Notes &amp; risks</summary><p>{text}</p></details></>;
import Tile from "../../components/Tile";
import { partnerByTarget, STEP_SLUGS } from "../../lib/partners";
import { connect, sendTx, aiPrompt, short, getProvider, walletList, chosenWallet } from "../../lib/wallet";
import { NAV } from "../../lib/nav";
import "./mobile.css";
import "./stage.css";
// App menu: every page from lib/nav.js. Site pages open with ?in=app (back bar to the app); plain files and /agentic as they are.
// Plain files and /agentic have no app shell: in the installed app they go through "Open in your browser?" (CLAUDE.md section 2).
const OUT = /\.(md|txt)$|^\/agentic/;
const inApp = (h) => (OUT.test(h) ? h : h.replace(/(#.*)?$/, (m) => `${h.includes("?") ? "&" : "?"}in=app${m}`));
const NAV_IC = { "/app?hub=1": "flag", "/create": "plus", "/agents": "bot", "/agents#embed": "code", "/judges": "award", "/contracts": "code", "/humans": "user", "/agentic": "globe", "/skill.md": "bot", "/llms.txt": "book", "/status": "globe", "/security": "award" };

const api = (p, opt) => fetch(p, opt).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "BNB Chain is busy. Try again in a moment."); return j; });
const FAQ = [
  ["Does it cost anything?", "No fee. Each step is one on-chain transaction with value 0, so you only pay gas (a fraction of a cent on BNB Chain)."],
  ["Can ZeroBots move my tokens?", "No. Every transaction has value 0 and asks for no token approval. You see a preview and approve each one."],
  ["Why do I need an Agent ID?", "It is how we keep bots out: wallets without one are blocked on-chain, and the blocked attempts are counted."],
  ["What do points get me?", "A HumanScore any app can read and soulbound badges. Points and badges are not tokens and have no cash value."],
  ["Do I sign in every time?", "No. Your address is remembered on this device. Only new on-chain actions need an approval in the Binance app."],
];
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
const COLORS = ["#6EA8FF", "#F2C94C", "#B57BFF", "#2EC4B6", "#FF5C8A", "#FF8A3D", "#9CE36B", "#5FD3E6"];
const initials = (s) => (s || "?").replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "Q";
const COST = "Gas only, under $0.01. No tokens leave your wallet.";
// The device's own wallet (AI sign-in link or connected wallet): only it may show its Agent ID name (owner 2026-12-16).
const MINE = "zb.mine";
const setMine = (a) => { try { localStorage.setItem(MINE, (a || "").toLowerCase()); } catch {} };
const isMine = (a) => { try { return !!a && localStorage.getItem(MINE) === a.toLowerCase(); } catch { return false; } };
const display = (me, addr) => me?.agentName || short(addr); // the Agent ID name of the address in view, else the short address
// Default avatar: the ZeroBots robot; a small shield marks a verified Agent ID.
const Avatar = ({ me, addr, live = false, size = 40 }) => <span className="uav ubot r1" aria-hidden="true"><R1Avatar address={addr} size={size} live={live} />{me?.hasAgentId && <IdBadge />}</span>; // R1 robot face per wallet (owner pick 2026-12-16); live only for the header
const IdBadge = () => (
  <svg className="idbadge" width="18" height="18" viewBox="0 0 24 24" aria-label="Agent ID verified" role="img">
    <path d="M12 2l7.5 3v6c0 4.6-3.1 8.8-7.5 10-4.4-1.2-7.5-5.4-7.5-10V5L12 2z" fill="#C6FF3D" /><path d="M8.2 12.2l2.6 2.6 5-5.2" fill="none" stroke="#0B0E11" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>);
const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>);
const LogoutIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></svg>);

function Ring({ value, size = 110, stroke = 10, font = 30 }) {
  const r = size / 2 - stroke, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flex: "none" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "var(--track)" }} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#C6FF3D" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c}
        strokeDashoffset={c * (1 - (value || 0) / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(.2,.7,.2,1)" }} />
      <text x={size / 2} y={size / 2 + font * 0.36} textAnchor="middle" fontFamily="Space Grotesk" fontWeight="700" fontSize={font} style={{ fill: "var(--ink)" }}>{value ?? "–"}</text>
    </svg>
  );
}

const HelpBtn = () => <button type="button" className="menub helpb" aria-label="ZeroBots AI" title="ZeroBots AI" onClick={() => dispatchEvent(new Event("zb:helper"))}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4" /><path d="M12 17.4h.01" /></svg></button>;

const Brand = ({ size = 26.7 }) => (
  <Link href="/" className="row" style={{ gap: 12, alignItems: "center", textDecoration: "none", justifyContent: "flex-start", minHeight: 44 }} aria-label="ZeroBots home" onClick={(e) => { if (installed()) { e.preventDefault(); scrollTo(0, 0); } }}>
    <Logo height={size} /></Link>);

// Menu icons: one stroke set so every row looks the same.
const PASS_ADDR = process.env.NEXT_PUBLIC_HUMAN_PASS || "0x2D85b9baCEc167f6799250d5E146070470e8C831"; // HumanPass on BNB Chain
const MI = {
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  flag: <path d="M5 21V4h11l-2 4 2 4H5" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  plus: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" /></>,
  bot: <><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 4v4M9 14h.01M15 14h.01" /></>,
  award: <><circle cx="12" cy="9" r="6" /><path d="M8.5 14L7 22l5-3 5 3-1.5-8" /></>,
  code: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />,
  book: <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 17h.01" /></>,
  chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  ext: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  pass: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M7 10h6M7 14h4" /></>,
};
const MIcon = ({ k, s = 18 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{MI[k]}</svg>;

// One message that asks Binance AI Pro to run several ZeroBots transactions in order (same format as /api/combo).
const comboMessage = stepsMessage;

function Tabs({ tab, go, addr, me, logout, copyAddr }) {
  return (
    <nav className="tabs" style={{ "--i": Math.max(0, ["home", "quests", "explorer", "pass"].indexOf(tab)) }}>
      <span className="tb-pill" aria-hidden="true" />
      <div className="sidebrand"><Brand /><Link href="/" className="homelink">← <span>Website</span></Link></div>
      {["home", "quests", "explorer", "pass"].map((k) => (
        <button key={k} className={`tb ${tab === k ? "on" : ""}`} aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}>
          <TabIcon k={k} />
          {k[0].toUpperCase() + k.slice(1)}
        </button>
      ))}
      {addr && <div className="topr"><button type="button" className="tb" onClick={() => dispatchEvent(new Event("zb:helper"))}><MIcon k="help" s={22} />Help</button><AcctMenu me={me} addr={addr} logout={logout} go={go} copyAddr={copyAddr} /></div>}
    </nav>
  );
}

// Bottom of the desktop menu column: one compact account button that opens a small menu (theme, language, install, card, log out).
function AcctMenu({ me, addr, logout, go, copyAddr }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="sideuser" ref={box}>
      {open && <div className="spop" role="menu" aria-label="Account menu">
        <div className="spop-r"><span>Light mode</span><ThemeToggle /></div>
        <div className="spop-r"><span>Language</span><LangPicker /></div>
        <button type="button" className="spop-a" role="menuitem" onClick={() => { setOpen(false); copyAddr(); }}><MIcon k="pass" s={16} />Copy wallet address</button>
        <a className="spop-a" role="menuitem" href={`https://bscscan.com/address/${addr}`} target="_blank" rel="noopener noreferrer"><MIcon k="ext" s={16} />View on BscScan</a>
        <InstallButton className="spop-a" />
        <button type="button" className="spop-a" role="menuitem" onClick={() => { setOpen(false); go("pass"); }}><MIcon k="user" s={16} />My ZeroBots card</button>
        <button type="button" className="spop-a" role="menuitem" onClick={() => { setOpen(false); logout(); }}><LogoutIcon />Log out</button>
      </div>}
      <button type="button" className="sacct" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen((o) => !o)}>
        <Avatar me={me} addr={addr} size={42} />
        <span className="sacct-t"><b>{display(me, addr)}</b><span>{me?.agentName ? short(addr) : <>{me?.hasAgentId ? "Agent ID ✓ · " : ""}{me?.points ?? 0} pts</>}</span></span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 14l5-5 5 5" /></svg>
      </button>
    </div>
  );
}

// Mon..Sun of the current UTC week; lit days are the current streak (ending today, or yesterday if not checked in yet).
function Week({ streak, today }) {
  const now = new Date(), dow = (now.getUTCDay() + 6) % 7; // 0 = Monday
  return <div className="days">{"MTWTFSS".split("").map((label, i) => {
    const back = dow - i; // days before today
    const run = today ? back : back - 1;
    const on = back >= 0 && run >= 0 && run < streak;
    return <span key={i} className={`${on ? "on" : ""}${i === dow ? " today" : ""}`} title={i === dow ? "Today" : undefined}>{label}{on && i === dow ? "✓" : ""}</span>;
  })}</div>;
}

// Quest icon: real ecosystem logo tile when the quest points at an ecosystem app, otherwise one of our 3D objects.
function QuestIcon({ c, size = 48 }) {
  const pt = c.tasks.map((t) => partnerByTarget(t.target)).find(Boolean);
  if (pt && !/Explorer/.test(c.name)) return <Tile p={pt} size={size} />;
  const img = /Explorer/.test(c.name) ? "medal" : /Genesis/.test(c.name) ? "robot" : "shield";
  return <span className="ico3d" style={{ width: size, height: size }}><img src={`/3d/${img}.webp`} alt="" width={size} height={size} /></span>;
}

const LAST = "zb.last."; // last loaded score and quests per wallet: shown at once on the next visit, then refreshed from the chain

export default function AppClient({ stats }) {
  const [account, setAccount] = useState(null);
  const accountRef = useRef(null); accountRef.current = account;
  const [addr, setAddr] = useState("");
  const [me, setMe] = useState(null);
  // A name read that failed during load (RPC hiccup) is tried again when the wallet reports its account.
  useEffect(() => {
    if (!me || me.agentName || !me.hasAgentId || !account || !addr || account.toLowerCase() !== addr.toLowerCase()) return;
    let live = true;
    walletAgentName(getProvider(), addr).then((n) => { if (n && live) setMe((m) => (m && m.address?.toLowerCase() === addr.toLowerCase() ? { ...m, agentName: n } : m)); });
    return () => { live = false; };
  }, [account, addr, me]);
  const [quests, setQuests] = useState([]);
  const [tab, setTab] = useState("home");
  const [qtab, setQtab] = useState("live"); // Quests: Live / Completed / Ended tabs (owner 2026-12-16)
  const [quest, setQuest] = useState(null);
  useEffect(() => { document.title = `${quest != null ? "Quest" : { quests: "Quests", explorer: "Explorer", pass: "My card" }[tab] || "Play"} · ZeroBots`; }, [tab, quest]);
  const [sheet, setSheet] = useState(null);
  const [menu, setMenu] = useState(false);
  const [leave, setLeave] = useState(null); // { url, label }: outside link waiting for "Open in your browser?"
  // "‹ Home" goes to the website home in a browser, but to the app's own Home tab inside the installed app.
  const toHome = (e) => { if (!installed()) return; e.preventDefault(); setQuest(null); setTab("home"); scrollTo(0, 0); };
  const [share, setShare] = useState(null); // { img, text, url }: the share sheet opens only when the player taps Share
  const [flow, setFlow] = useState(null);
  const [done, setDone] = useState(null);
  const [proofTx, setProofTx] = useState({});
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [noWallet, setNoWallet] = useState(false);
  const [picker, setPicker] = useState(null);
  const onConnectRef = useRef(null);
  const [found, setFound] = useState({});
  const [proofOpen, setProofOpen] = useState({}); // paste fields stay open once opened
  const [reply, setReply] = useState("");
  const [combo, setCombo] = useState(null); // today's ready steps (quick: without the partner-log search)
  const [now, setNow] = useState(() => Date.now());
  const [devSeen, setDevSeen] = useState(true);
  const [copied, setCopied] = useState("");
  const fold = useRef(null);
  const poll = useRef(null);
  const openAddr = useRef(null);
  // Phones: "Read address from QR screenshot" first (the owner's tested easiest way); desktop: Sign in with my AI first.
  const [phone, setPhone] = useState(false);
  const [pwa, setPwa] = useState(false); // opened from the Home Screen (class set by the <head> script) or launched via start_url
  useEffect(() => { setPwa(document.documentElement.classList.contains("pwa") || new URLSearchParams(location.search).get("source") === "pwa"); }, []);
  useEffect(() => { if (pwa && !addr) api("/api/quests").then((q) => setQuests(q.quests || [])).catch(() => {}); }, [pwa, addr]);
  useEffect(() => { setPhone(matchMedia("(max-width: 899px)").matches); }, []);

  const say = (msg, err) => { setToast({ msg, err }); setTimeout(() => setToast(null), 4000); };

  const load = useCallback(async (a) => {
    const tok = ownTok(a);
    const [h, q] = await Promise.all([api(`/api/human/${a}${tok ? `?own=${tok}` : ""}`), api(`/api/quests?address=${a}`)]);
    // Owner 2026-12-16: the Agent ID name only for the player's own wallet (signed AI link, AI sign-in link, connected wallet);
    // a typed address or tx hash shows the short address. Public pages (/humans, /u, boards) show short addresses only.
    // The public demo wallet shows "ZeroBots" in ?demo views (videos, screenshots), never the owner's personal name.
    if (h && !h.agentName && a.toLowerCase() === DEMO.toLowerCase() && new URLSearchParams(location.search).get("demo")) h.agentName = "ZeroBots";
    if (h && !h.agentName && h.hasAgentId && (tok || isMine(a))) h.agentName = await walletAgentName(getProvider(), a);
    setMe(h); setQuests(q.quests || []);
    try { localStorage.setItem(LAST + a.toLowerCase(), JSON.stringify({ h, q: q.quests || [] })); } catch {}
    return { h, q: q.quests || [] };
  }, []);

  // "Sign in with my AI" link (?login=&addr=&sig=): view-only sign-in, the params are removed from the URL at once.
  const signInLink = async (l) => {
    const r = await verifyLogin(l);
    if (r.error) return say(r.error, true);
    localStorage.setItem("zb.verified", r.verified ? r.address : "");
    saveOwn(r.address, r.own);
    setMine(r.byAddress ? "" : r.address);
    setAddr(r.address);
    say(r.verified ? "Signed in · Verified ✓" : r.byAddress ? "Signed in by address" : "Signed in (view-only)");
  };
  // "Sign in with a transaction": the sender of any tx from the Agentic Wallet is the address (view-only).
  const signInTx = async (txHash) => {
    try {
      const r = await api("/api/login/tx", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ txHash }) });
      localStorage.setItem("zb.verified", "");
      setMine("");
      setAddr(r.address);
      say(r.hasAgentId ? "Signed in (view-only) · Agent ID ✓" : "Signed in (view-only). This wallet has no Agent ID.", !r.hasAgentId);
    } catch (e) { say(e.message, true); }
  };
  const signInAddr = (a) => { localStorage.setItem("zb.verified", ""); setMine(""); setAddr(a); };

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const login = parseLoginLink(window.location.search);
    if (login) { ["login", "addr", "sig"].forEach((k) => p.delete(k)); history.replaceState(null, "", location.pathname + (p.toString() ? `?${p}` : "") + location.hash); signInLink(login); }
    const qid = p.get("quest");
    if (qid != null && /^\d+$/.test(qid)) setQuest(Number(qid));
    const q = p.get("address") || (p.get("demo") ? DEMO : "") || localStorage.getItem("zb.addr") || "";
    if (/^0x[0-9a-fA-F]{40}$/.test(q)) setAddr(q);
    const eth = getProvider();
    // ?connect=1 (landing "Connect wallet"): only when nobody is signed in on this device; never a popup for a remembered address.
    if (p.get("connect")) {
      p.delete("connect"); history.replaceState(null, "", location.pathname + (p.toString() ? `?${p}` : "") + location.hash);
      if (!q) setTimeout(() => onConnectRef.current(), 200); // give EIP-6963 wallets a moment to announce
    }
    if (eth?.request) eth.request({ method: "eth_accounts" }).then((a) => { if (a?.[0]) { setAccount(a[0]); if (!q) setAddr(a[0]); } }).catch(() => {});
  }, []);
  useEffect(() => { if (addr) { localStorage.setItem("zb.addr", addr); try { const c = JSON.parse(localStorage.getItem(LAST + addr.toLowerCase()) || "null"); if (c?.h) { setMe(isMine(addr) || ownTok(addr) || addr.toLowerCase() === DEMO.toLowerCase() ? c.h : { ...c.h, agentName: "" }); setQuests(c.q || []); } } catch {} load(addr).catch(() => new Promise((ok) => setTimeout(ok, 2500)).then(() => load(addr))).catch((e) => say(e.message, true)); } }, [addr, load]);
  useEffect(() => () => clearInterval(poll.current), []);
  // Live status: back from the Binance app (tab visible / focused again) or a Daily Hub refresh -> re-read on-chain state.
  useEffect(() => {
    if (!addr) return;
    let last = 0;
    const again = () => { if (document.visibilityState !== "visible" || Date.now() - last < 4000) return; last = Date.now(); load(addr).catch(() => {}); };
    addEventListener("focus", again); document.addEventListener("visibilitychange", again); addEventListener("zb:refresh", again);
    return () => { removeEventListener("focus", again); document.removeEventListener("visibilitychange", again); removeEventListener("zb:refresh", again); };
  }, [addr, load]);
  const { standalone } = useInstall();
  // PWA: the service worker (public/sw.js) keeps the app shell offline; registered from /app only.
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {}); }, []);
  // New release while the app sat open (iOS keeps an installed app in memory): reload when the user comes back to it.
  useEffect(() => {
    const check = () => { if (document.visibilityState === "visible") fetch("/api/version", { cache: "no-store" }).then((r) => r.json()).then((v) => { if (v.build && process.env.BUILD_AT && v.build !== process.env.BUILD_AT) location.reload(); }).catch(() => {}); };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  // Done popup: Esc closes it and returns to Home (same as the ✕ and a backdrop click).
  useEffect(() => {
    if (!done) return;
    const k = (e) => { if (e.key === "Escape") { setDone(null); setTab("home"); setQuest(null); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [done]);
  useEffect(() => { setDevSeen(!!localStorage.getItem("zb.dev")); const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  useEffect(() => {
    if (!addr || !me?.hasAgentId || flow || done) return;
    let stop = false;
    // quick list first, then the full one: it adds the points claims for ecosystem transactions found on BNB Chain,
    // so those claims ride along in the next Daily Hub / combo copy instead of a separate "Get my points" message
    api(`/api/combo?address=${addr}&quick=1`).then((r) => { if (!stop) setCombo(r.steps); }).catch(() => {})
      .then(() => api(`/api/combo?address=${addr}`)).then((r) => { if (!stop && r?.steps) setCombo(r.steps); }).catch(() => {});
    return () => { stop = true; };
  }, [addr, me?.hasAgentId, me?.points, me?.hasPass, me?.checkIn?.checkedInToday, flow, done]);
  // Auto-detect ecosystem transactions (no hash pasting): every 20s while a quest or the Explorer is open.
  const watching = me?.hasPass && (quest != null || tab === "explorer") && !flow && !done;
  useEffect(() => {
    if (!watching) return;
    let stop = false;
    const run = () => api(`/api/attest/auto?address=${addr}${quest != null ? `&campaign=${quest}` : ""}`)
      .then((r) => { if (!stop && r.found) setFound((f) => { const n = { ...f }; r.found.forEach((x) => { n[`${x.campaignId}-${x.taskId}`] = x; }); return n; }); })
      .catch(() => {});
    // every 10 s, and at once when the player comes back from the Binance app or the ecosystem site
    const back = () => document.visibilityState === "visible" && run();
    run(); const id = setInterval(run, 10000);
    document.addEventListener("visibilitychange", back); addEventListener("focus", back);
    return () => { stop = true; clearInterval(id); document.removeEventListener("visibilitychange", back); removeEventListener("focus", back); };
  }, [watching, addr, quest]);

  const isMe = account && addr && account.toLowerCase() === addr.toLowerCase();
  const fingerprint = (h, q) => JSON.stringify([h.hasPass, h.zbtestClaimed, h.checkIn.totalDays, h.points, q.map((c) => [c.badgeClaimed, c.tasks.map((t) => t.done)])]);

  async function openAction(action, extra, title) {
    try {
      const qs = new URLSearchParams({ action, from: addr, ...extra });
      const tx = await api(`/api/tx?${qs}`);
      setSheet({ tx, title: action === "task" ? tx.summary : title, mode: isMe ? "wallet" : "ai" });
    } catch (e) { say(e.message, true); }
  }

  async function verifyProof(c, t, pasted) {
    const txHash = (pasted ?? proofTx[`${c.id}-${t.id}`] ?? "").trim();
    if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) return say("Paste the transaction hash (0x… 66 characters) of what you did in that app.", true);
    setBusy(true);
    try {
      const r = await api("/api/attest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: addr, campaignId: c.id, taskId: t.id, txHash }) });
      setSheet({ tx: r.next, title: `Get points: ${t.label}`, mode: isMe ? "wallet" : "ai" });
    } catch (e) { say(e.message, true); } finally { setBusy(false); }
  }

  function startWatch(f) {
    const before = me && fingerprint(me, quests);
    const scoreBefore = me?.score, pointsBefore = me?.points;
    clearInterval(poll.current);
    let n = 0;
    poll.current = setInterval(async () => {
      n++;
      try {
        const { h, q } = await load(addr);
        if (fingerprint(h, q) !== before) {
          clearInterval(poll.current);
          setFlow(null);
          localStorage.setItem("zb.dev", "1"); setDevSeen(true);
          markAction();
          window.scrollTo(0, 0);
          setDone({ title: f.title, hash: f.hash, scoreBefore, scoreAfter: h.score, pointsBefore, pointsAfter: h.points, streak: h.checkIn.currentStreak, checkin: h.checkIn.checkedInToday && !me?.checkIn?.checkedInToday });
        }
      } catch {}
      if (n > 90) clearInterval(poll.current); // stop after about 12 minutes
    }, 8000);
  }

  async function continueSheet() {
    const s = sheet;
    if (s.mode === "ai") {
      setSheet(null);
      const f = { tx: s.tx, title: s.title, kind: "ai" };
      setFlow(f); startWatch(f);
      return;
    }
    if (!isMe) return say("Connect this wallet first, or choose Ask my AI.", true);
    setBusy(true);
    try {
      const hash = await sendTx(account, s.tx);
      setSheet(null);
      const f = { tx: s.tx, title: s.title, kind: "wallet", hash };
      setFlow(f); startWatch(f);
    } catch (e) { say(e.shortMessage || e.message || "Cancelled", true); } finally { setBusy(false); }
  }

  // Copy with a visible "Copied ✓" on the button; when the browser blocks copying, open the message with its text selected.
  async function copyAI(text = flow.message || aiPrompt(flow.tx), key = "msg") {
    if (await copy(text)) { setCopied(key); setTimeout(() => setCopied(""), 2000); if (key === "msg") say("Copied ✓ Now paste it in Binance AI Pro."); return; }
    if (key === "msg" && fold.current) { fold.current.open = true; selectText(fold.current.querySelector(".msg")); }
    say("Copy blocked by this browser. Long-press the message → Copy.", true);
  }

  // Opens at once with the ready steps (fast read); the partner-log search runs meanwhile and adds what it finds.
  async function openCombo() {
    const mk = (steps, message, scanning) => ({ tx: steps[0], title: `Today's combo: ${steps.length} step${steps.length > 1 ? "s" : ""}`, kind: "ai", message: message || comboMessage(steps), steps, scanning });
    const ready = combo?.length ? combo : null;
    if (ready) { const f = mk(ready, null, true); setFlow(f); startWatch(f); } else setBusy(true);
    try {
      const r = await api(`/api/combo?address=${addr}`);
      if (!r.steps.length) { setFlow(null); clearInterval(poll.current); return say(r.note || "Nothing to do right now. Come back tomorrow for your check-in."); }
      setFlow((cur) => (ready && !cur) ? cur : mk(r.steps, r.message, false)); // keep closed if the user left
      if (!ready) startWatch(mk(r.steps, r.message, false));
    } catch (e) { if (ready) setFlow((cur) => cur && { ...cur, scanning: false }); else say(e.message, true); } finally { setBusy(false); }
  }

  // Paste the AI's whole reply: every 0x…64 hash in it is checked against the wallet's pending ecosystem tasks at once.
  async function verifyReply(text = reply) {
    const hashes = [...new Set(text.match(/0x[0-9a-fA-F]{64}/g) || [])];
    if (!hashes.length) return say("No transaction hash found in that text.", true);
    setBusy(true);
    try {
      const r = await api("/api/attest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: addr, txHashes: hashes }) });
      const ok = r.results.filter((x) => x.ok);
      setReply("");
      if (!ok.length) { load(addr).catch(() => {}); return say(`Checked ${hashes.length} hash(es). No unclaimed ecosystem task in them (ZeroBots check-ins count by themselves).`); }
      const steps = ok.map((x) => x.next);
      const f = { tx: steps[0], title: `Claim ${ok.length} verified task${ok.length > 1 ? "s" : ""}`, kind: "ai", message: comboMessage(steps), steps };
      setFlow(f); startWatch(f);
    } catch (e) { say(e.message, true); } finally { setBusy(false); }
  }

  // Ecosystem quest message with the exact call, read fresh on the server. ClipboardItem takes the fetch as a promise, so iOS keeps
  // the tap gesture; browsers without it fetch first, then copy.
  async function copyPartner(pt) {
    const get = () => fetch(`/api/partner-step?slug=${pt.slug}&from=${addr}`, { cache: "no-store" }).then((r) => r.json()).then((j) => { if (!j.message) throw new Error(j.error || "Try again"); return j.message; });
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try { const p = get(); await navigator.clipboard.write([new ClipboardItem({ "text/plain": p.then((t) => new Blob([t], { type: "text/plain" })) })]); await p; return say("Copied ✓ Paste it in Binance AI Pro"); }
      catch (e) { if (e?.message && !/Document|NotAllowed|clipboard/i.test(e.name + e.message)) return say(e.message, true); }
    }
    try { await copyText(await get()); } catch (e) { say(e.message, true); }
  }
  async function copyText(t) {
    if (await copy(t)) say("Copied ✓ Paste it in Binance AI Pro, then paste the tx hash here.");
    else say("Copy blocked by this browser. Long-press the text to copy it.", true);
  }

  async function onConnect(rdns) {
    const list = walletList();
    if (!rdns && list.length > 1 && !chosenWallet()) { setSheet(null); setPicker(list); return; } // several wallets installed: let the user pick
    setPicker(null);
    if (!rdns && !getProvider()) { setSheet(null); setNoWallet(true); return; }
    try { const a = await connect(rdns); setAccount(a); setMine(a); setAddr(a); } catch (e) { say(e.message, true); }
  }

  const Toast = toast && <div className={`toast ${toast.err ? "err" : ""}`} role="status">{toast.msg}</div>;
  const ReplyInner = (<>
    <PasteField textarea value={reply} onChange={setReply} pick={(s) => (pickTx(s) ? s : null)} onValid={verifyReply} placeholder="Paste the AI reply or tx hashes (0x…)" aria-label="AI reply or transaction hashes" />
    <button className="btn sm ghost" disabled={busy || !reply.trim()} onClick={() => verifyReply()}>{busy ? "Checking…" : "Check these transactions"}</button></>);
  const ReplyBox = (
    <div className="card in">
      <b>Paste Binance AI Pro&apos;s reply</b>
      <p className="dim xs">Ecosystem app done? Paste the whole reply here. We find every transaction hash in it and verify them all at once.</p>
      {ReplyInner}
    </div>);

  onConnectRef.current = onConnect;
  const Picker = picker && (
    <Sheet onClose={() => setPicker(null)} label="Choose a wallet">
      <h3>Choose a wallet</h3>
      <p className="mute s">You have more than one wallet installed. We remember your choice on this device.</p>
      {picker.map((w) => (
        <button key={w.rdns} className="opt" onClick={() => onConnect(w.rdns)}>
          <img src={w.icon} alt="" width="32" height="32" style={{ borderRadius: 8 }} /><span className="f"><b>{w.name}</b></span>
        </button>))}
    </Sheet>);
  const NoWallet = noWallet && (
    <Sheet onClose={() => setNoWallet(false)} label="No wallet in this browser">
      <h3>No wallet in this browser</h3>
      <p className="mute s">That is fine. Pick one way to play:</p>
      <button className="opt on" onClick={() => { setNoWallet(false); if (addr) { setAddr(""); setMe(null); } setTimeout(() => { openAddr.current?.(); const o = document.querySelector(".others"); if (o) { o.open = true; o.scrollIntoView({ block: "center" }); } }, 150); }}>
        <span className="oi">🤖</span><span className="f"><b>Play with Binance AI Pro</b><span className="rec">Easiest</span><br /><span className="dim xs">Sign in with your Agentic Wallet. Binance AI Pro sends each step, you approve.</span></span></button>
      <a className="opt" href="https://metamask.io/download/" target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
        <span className="oi">🦊</span><span className="f"><b>Install MetaMask</b><br /><span className="dim xs">A browser wallet. Your Agent ID must be in that wallet to play.</span></span></a>
      <div className="opt" style={{ cursor: "default" }}>
        <span className="oi">📱</span><span className="f"><b>Open in Binance Wallet app</b><br /><span className="dim xs">In the Binance app open Web3 Wallet, Discover, and enter zerobots.network/app.</span></span></div>
    </Sheet>);

  const ic = (d) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
  const signInCards = (<div className="sgn">
          <div className="sgn-h in"><h2>Sign in</h2><p>One time. We only need your wallet address.</p></div>
          <section className="card sgw in" aria-label="Use your Agentic Wallet">
            <div className="sgw-hd"><span className="sgr-ic" aria-hidden="true">{ic(<><rect x="4" y="7" width="16" height="12" rx="3" /><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6" /></>)}</span><span><b>Use your Agentic Wallet</b><small>Takes under a minute.</small></span></div>
            <AiCopyBlock onLink={signInLink} say={say} />
          </section>
          <button type="button" className="sgn-demo" onClick={() => setAddr(DEMO)}><span>Just looking?</span> <b>Open the live demo</b></button>
          <details className="others in"><summary>Other ways</summary>
          <section className="sgl" aria-label="Other ways to sign in">
            <PasteRow defOpen openRef={openAddr} icon={ic(<><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18M16 14.5h2" /></>)} title="Wallet address" hint="Agentic Wallet → Receive" pick={pickAddr} onValid={signInAddr} placeholder="Paste your wallet address 0x…" label="Wallet address" bad="That is not a wallet address (0x + 40 characters)" />
            <PasteRow defOpen icon={ic(<><path d="M7 4v16M17 4v16M4 9h16M4 15h16" /></>)} title="Transaction hash" hint="Any tx your wallet sent" pick={pickTx} onValid={signInTx} placeholder="Paste a tx hash 0x…" label="Transaction hash or BscScan link" bad="That is not a tx hash (0x + 64 characters)" />
            <ChevronRow icon={ic(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>)} title="Wallet browser" hint="MetaMask or Binance app" onClick={() => onConnect()} />
          </section></details>
          <p className="sgn-note">View-only sign-in. No keys, no pairing. You approve every action in the Binance app.</p>
  </div>);

  // Opened from the Home Screen and signed out: the full app shell with the 4 tabs, never the website look.
  // Warm the share card (a 1080x1350 PNG drawn on the server, ~6 s cold) while the player looks at the app, so "Share" opens at once.
  const meReady = !!me;
  useEffect(() => {
    if (!addr || !meReady || tab !== "pass") return; // only on the Pass tab, where Share lives: every warm-up is a server render (Vercel CPU)
    const tok = ownTok(addr);
    const t = setTimeout(() => fetch(`/api/card?address=${addr}${tok ? `&own=${tok}` : ""}&f=story`).catch(() => {}), 0);
    return () => clearTimeout(t);
  }, [addr, meReady, tab === "pass"]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!addr && pwa) {
    const goTab = (k) => { setTab(k); window.scrollTo(0, 0); };
    const nav = (title) => <div className="nav"><span /><span>{title}</span><HelpBtn /></div>;
    const signInFirst = (what) => <div className="card in"><b>Sign in to {what}</b><p className="mute s" style={{ marginTop: 4 }}>One time on this device. No keys, nothing to install.</p><button className="btn sm" onClick={() => goTab("home")}>Sign in</button></div>;
    const qlist = quests.filter((c) => !c.unlisted && c.active !== false).map((c, i) => <div key={c.id} onClickCapture={(e) => { e.stopPropagation(); goTab("home"); say("Sign in once to start a quest."); }}>{questCard(c, i)}</div>);
    const body = tab === "quests" ? <>{nav("Quests")}<div className="scroll">{signInFirst("start a quest")}<div className="qgrid">{qlist}</div><NoValue /></div></>
      : tab === "explorer" ? <>{nav("Explorer")}<div className="scroll">{signInFirst("earn from ecosystem apps")}<NewToday /><NoValue /></div></>
      : tab === "pass" ? <>{nav("Human Pass")}<div className="scroll"><div className="empty"><img src="/3d/card.webp" alt="" width="96" height="96" /><b>Your Human Pass lives here</b><span className="dim s">Score, streak and badges, read on-chain.</span></div>{signInFirst("see your Human Pass")}<NoValue /></div></>
      : <><div className="nav"><Brand /><span /><span className="navr"><HelpBtn /><LangPicker /></span></div><div className="scroll">{signInCards}</div></>;
    return (
      <div className="zm"><div className="col withnav">
        <div className="main">{body}</div>
        <Tabs tab={tab} addr={null} me={null} logout={logout} go={goTab} />
      </div>{NoWallet}{Picker}{Toast}</div>
    );
  }

  if (!addr) {
    return (
      <div className="zm onb"><div className="col">
        <div className="onb-l in">
          <div className="hd" style={{ justifyContent: "space-between" }}><Brand /><span className="onbtop"><button type="button" className="homelink onbhelp" onClick={() => dispatchEvent(new Event("zb:helper"))}>Help</button><Link href="/" className="homelink">← Home</Link></span></div>
          <div className="onb-h">
            <div className="onbh"><div><h1>Play with <span className="l">your AI</span></h1><p className="onbp">Sign in with your Agentic Wallet, then earn points on BNB Chain.</p></div><img className="onb3d" src="/3d/robot.webp" alt="" width="150" height="150" /></div>
          </div>
        </div>
        <div className="scroll onb-r">
          {signInCards}
          {phone && <div className="c"><InstallButton className="btn sm ghost" label="Add to Home Screen" /></div>}
          <div className="faq in" style={{ animationDelay: ".18s" }}>
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
          <div className="onbsoc"><Social size={18} /><LangPicker up /><ThemeToggle /></div>
          <Notes className="c" />
        </div>
        <div className="onb-s in">
            <ol>
              <li><i>1</i><span><b>Have a Binance Agent ID</b><small>One Agent ID is one player. It can&apos;t be sold or moved.</small></span></li>
              <li><i>2</i><span><b>Turn on Developer Mode</b><small>Binance app, Agentic Wallet, Settings. Keep about 0.001 BNB for gas.</small></span></li>
              <li><i>3</i><span><b>Sign in, then play</b><small>Copy one message a day and approve each step.</small></span></li>
            </ol>
            {stats && [stats.passes, stats.checkIns, stats.blocked].every(Number.isFinite) && <div className="stats"><div><b>{stats.passes}</b><span>Human Passes</span></div><div><b>{stats.checkIns}</b><span>Check-ins</span></div><div><b>{stats.blocked}</b><span>Bots blocked</span></div></div>}
        </div>
      </div>{NoWallet}{Picker}{Toast}</div>
    );
  }

  if (!me) return <div className="zm"><div className="col withnav"><div className="main"><div className="scroll" style={{ paddingTop: 24 }} aria-busy="true">
    <div className="skel" style={{ height: 150 }} /><div className="skel half" style={{ height: 150 }} /><div className="skel" style={{ height: 120 }} />
    <div className="wait"><span className="spin" />Reading BNB Chain…</div></div></div></div>{Toast}</div>;

  const ShareSheet = share && <ShareScreen s={share} onClose={() => setShare(null)}
    onPlay={() => { setShare(null); setDone(null); setQuest(null); setTab("home"); window.scrollTo(0, 0); }}
    onPass={() => { setShare(null); setDone(null); setQuest(null); setTab("pass"); window.scrollTo(0, 0); }} />;

  if (done) {
    const dp = (done.pointsAfter ?? 0) - (done.pointsBefore ?? 0);
    const home = () => { setDone(null); setTab("home"); setQuest(null); };
    return (
      <div className="zm"><div className="donewrap" onClick={(e) => { if (e.target === e.currentTarget) home(); }}><div className="donecard in" role="dialog" aria-modal="true" aria-labelledby="donet">
        <div className="glow" />
        <button type="button" className="dclose" aria-label="Close" onClick={home}>✕</button>
        <img className="done3d" src={`/3d/${done.checkin ? "flame" : "medal"}.webp`} alt="" width="120" height="120" />
        <h2 id="donet">Done <span className="l">✓</span></h2>
        <p className="mute">{done.title}</p>
        <div className="chips dchips">
          {dp > 0 && <span className="ch l">+{dp} points</span>}
          {done.streak > 0 && <span className="ch">{done.streak}-day streak</span>}
          <span className="ch">{done.scoreBefore != null && done.scoreBefore !== done.scoreAfter ? <>HumanScore {done.scoreBefore} → <b className="l">{done.scoreAfter}</b></> : <>HumanScore <b className="l">{done.scoreAfter}</b></>}</span>
        </div>
        <div className="dbtns">
          <button type="button" className="btn" onClick={home}>Back to home</button>
          <button type="button" className="btn ghost" onClick={() => setShare({ address: addr, tx: done.hash, title: "Show off your progress", text: `I just proved I'm a real player on @zero_bots: HumanScore ${done.scoreAfter} on BNB Chain. Zero bots. Real players.` })}><ShareIcon /> Share</button>
        </div>
        <div className="row xs dfoot">
          <a className="dim" target="_blank" rel="noreferrer" href={done.hash ? `https://bscscan.com/tx/${done.hash}` : `https://bscscan.com/address/${addr}`}>Proof on BscScan ↗</a>
        </div>
        <Notes />
      </div></div>{ShareSheet}{Toast}</div>
    );
  }

  if (flow) {
    const n = flow.steps?.length || 1;
    const close = () => { clearInterval(poll.current); setFlow(null); };
    const label = (x) => (flow.steps ? x.summary || flow.title : flow.title).replace(/^Complete quest \d+, task \d+: /, "");
    return (
      <div className="zm"><div className="col flowc">
        <div className="nav"><button className="back" aria-label="Back" onClick={close}>←</button><span>{flow.kind === "ai" ? "Do it with Binance AI Pro" : "Sent"}</span><span /></div>
        {flow.kind === "ai" ? (
          <div className="flowg">
            <div className="card in fl">
              <span className="kick">{n} approval{n > 1 ? "s" : ""} · gas only</span>
              <h2 className="ft">{flow.title}</h2>
              <WherePaste />
              <div className="execchip"><span>If the AI stops after the preview, reply: <b>Yes, execute it</b></span><button type="button" onClick={() => copyAI("Yes, execute it", "exec")}>{copied === "exec" ? "Copied ✓" : "Copy"}</button></div>
              <button className="btn dcopy" onClick={() => copyAI()}>{copied === "msg" ? "Copied ✓" : "Copy for Binance AI Pro"}</button>
              <details className="fold" ref={fold}><summary>Show message</summary><div className="msg">{flow.message || aiPrompt(flow.tx)}</div></details>
              <AiErrorLink />
              {!devSeen && <div className="devchip"><span><b>First time?</b> Binance app, Agentic Wallet, Settings: turn on Developer Mode. Keep about 0.001 BNB for gas.</span>
                <button aria-label="Dismiss" onClick={() => { localStorage.setItem("zb.dev", "1"); setDevSeen(true); }}>×</button></div>}
            </div>
            <div className="card in fr" style={{ animationDelay: ".08s" }}>
              <b>You will approve</b>
              <div className="pvc">
                {(flow.steps || [flow.tx]).slice(0, 4).map((x, i) => <div key={i}><span>{n > 1 ? `Step ${i + 1}` : "Action"}</span><b>{label(x)}</b></div>)}
                {n > 4 && <div><span>And</span><b>{n - 4} more</b></div>}
                <div><span>Cost</span><b>gas only</b></div><div><span>Your tokens</span><b className="l">None leave your wallet</b></div>
              </div>
              {flow.scanning && <p className="dim xs" style={{ marginTop: 10 }}>Looking for ecosystem transactions on BNB Chain… found ones are added here.</p>}
              <div className="wait live"><span className="spin" />Waiting… we detect it automatically</div>
              <details className="fold"><summary>Already done? Paste the AI reply or tx hash</summary>{ReplyInner}</details>
              <Notes text={`${AI_DISCLAIMER} ${RISK}`} />
            </div>
          </div>
        ) : (
          <div className="flowg one"><div className="card in fr">
            <b>Transaction sent</b><div className="mono">{short(flow.hash)}</div>
            <a className="dim xs" target="_blank" rel="noreferrer" href={`https://bscscan.com/tx/${flow.hash}`} style={{ textDecoration: "underline" }}>View on BscScan</a>
            <div className="wait live"><span className="spin" />Waiting for it on BNB Chain…</div>
          </div></div>
        )}
        {flow.kind === "ai" && <div className="dock mcopy"><button className="btn" onClick={() => copyAI()}>{copied === "msg" ? "Copied ✓" : "Copy for Binance AI Pro"}</button></div>}
      </div>{Toast}</div>
    );
  }

  const ms = 86400000 - (now % 86400000); // to the next 00:00 UTC
  const resetIn = `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor((ms % 3600000) / 60000)).padStart(2, "0")}`;
  function logout() { localStorage.removeItem(LAST + addr.toLowerCase()); setAddr(""); setMe(null); localStorage.removeItem("zb.addr"); localStorage.removeItem("zb.verified"); localStorage.removeItem("zb.own"); setMine(""); }
  const camp = quest != null ? quests.find((c) => c.id === quest) : null;
  const allTasks = quests.flatMap((c) => c.tasks.map((t) => ({ ...t, c })));
  const proofTasks = allTasks.filter((t) => t.needsProof && t.c.active !== false);
  const badges = quests.filter((c) => c.badgeClaimed);
  const b = me.breakdown || {};

  const ActionSheet = sheet && (
    <Sheet onClose={() => setSheet(null)} locked={busy} label={sheet.title}>
      <h3>{sheet.title}</h3>
      <p className="mute s">Choose how you want to do it.</p>
      <button className={`opt ${sheet.mode === "ai" ? "on" : ""}`} onClick={() => setSheet({ ...sheet, mode: "ai" })}>
        <span className="oi">🤖</span><span className="f"><b>Use Binance AI Pro</b><span className="rec">Easiest</span><br /><span className="dim xs">Copy one message into Binance AI Pro. You approve in the Binance app.</span></span><span className={`radio ${sheet.mode === "ai" ? "on" : ""}`} />
      </button>
      <button className={`opt ${sheet.mode === "wallet" ? "on" : ""}`} onClick={() => (isMe ? setSheet({ ...sheet, mode: "wallet" }) : onConnect())}>
        <span className="oi">👛</span><span className="f"><b>Use my wallet</b><br /><span className="dim xs">{isMe ? "Sign here with your connected wallet." : "Connect a wallet that opens websites."}</span></span><span className={`radio ${sheet.mode === "wallet" ? "on" : ""}`} />
      </button>
      <div className="pvc"><div><span>What happens</span><b>{sheet.title}</b></div><div><span>Cost</span><b>gas only</b></div><div><span>Your tokens</span><b className="l">None leave your wallet</b></div></div>
      <button className="btn" style={{ marginTop: 14 }} disabled={busy} onClick={continueSheet}>{busy ? "Waiting for wallet…" : "Continue"}</button>
    </Sheet>);

  const goTab = (k) => { setQuest(null); setTab(k); window.scrollTo(0, 0); };
  const close = () => setMenu(false);
  const ask = (url, label) => (e) => { e.preventDefault(); close(); setTimeout(() => setLeave({ url, label }), 250); };
  const copyAddr = () => copy(addr).then((y) => say(y ? "Address copied ✓" : "Copy blocked"));
  const Leave = leave && (
    <Sheet onClose={() => setLeave(null)} label="Open in your browser?">
      <h3>Open in your browser?</h3>
      <p className="mute s" style={{ overflowWrap: "anywhere" }}>{leave.label}: {leave.url.replace(/^https:\/\//, "").replace(/\/$/, "")}</p>
      <div className="row" style={{ gap: 10, marginTop: 16 }}>
        <button type="button" className="btn ghost" style={{ marginTop: 0 }} onClick={() => setLeave(null)}>Cancel</button>
        <a className="btn" style={{ marginTop: 0 }} href={leave.url} target="_blank" rel="noopener noreferrer" onClick={() => setTimeout(() => setLeave(null), 300)}>Open</a>
      </div>
    </Sheet>);
  const Row = ({ href, ic, ext, children, onClick }) => {
    const inner = <><span className="dr-i"><MIcon k={ic} /></span>{children}<span className="dr-chev" aria-hidden="true">{ext ? <MIcon k="ext" s={15} /> : "›"}</span></>;
    return href ? <a className="dr-a" href={href} {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} onClick={ext ? ask(href, children) : close}>{inner}</a> : <button type="button" className="dr-a" onClick={onClick}>{inner}</button>;
  };
  const Menu = (
    <Drawer open={menu} onClose={close} label="Menu"
      top={<button type="button" className="msu msu-copy" onClick={copyAddr} aria-label={`Copy wallet address ${short(addr)}`}><Avatar me={me} addr={addr} /><span className="msu-t"><b>{display(me, addr)}</b><span className="dim xs mono">{short(addr)} <MIcon k="copy" s={13} /> · {me.points} points</span></span></button>}
>
      <p className="dr-h">Account</p>
      <Row ic="user" onClick={() => { close(); setQuest(null); setTab("pass"); window.scrollTo(0, 0); }}>My ZeroBots card</Row>
      <InstallButton className="dr-a dr-inst" />
      <p className="dr-h">Explore</p>
      <Row ic="flag" onClick={() => { close(); setQuest(null); setTab("quests"); window.scrollTo(0, 0); }}>Quests</Row>
      <Row ic="compass" onClick={() => { close(); setQuest(null); setTab("explorer"); window.scrollTo(0, 0); }}>Explorer</Row>
      {NAV.map(([g, links], i) => <Fragment key={g}>{i > 0 && <p className="dr-h">{g}</p>}{links.filter(([h]) => h !== "/app" && h !== "/#explorer").map(([h, t]) => <Row key={h} ic={NAV_IC[h] || "book"} href={inApp(h)} ext={OUT.test(h)}>{t}</Row>)}</Fragment>)}
      <p className="dr-h">Support</p>
      <Row ic="help" onClick={() => { close(); setTimeout(() => dispatchEvent(new Event("zb:helper")), 250); }}>Help &amp; support</Row>
      <Row ic="chat" href="https://t.me/zerobots_chat" ext>Telegram community</Row>
      <Row ic="globe" href="https://zerobots.network/" ext>Open website</Row>
      <button type="button" className="dr-a dr-out" onClick={() => { close(); logout(); }}><span className="dr-i"><LogoutIcon /></span>Log out</button>
      <div className="dr-set"><p className="dr-h">Settings</p><div className="dr-row"><span>Light mode</span><ThemeToggle /></div><div className="dr-row"><span>Language</span><LangPicker up /></div><Social className="dr-soc" size={18} /></div>
    </Drawer>);

  const taskRow = (t, c) => { const pt = t.needsProof ? partnerByTarget(t.target) : null; return (
    <div key={`${c.id}-${t.id}`} className="li" style={{ cursor: "default", flexWrap: "wrap" }}>
      {pt ? <Tile p={pt} size={44} /> : <span className="ico" style={{ background: COLORS[(c.id * 3 + t.id) % COLORS.length] }}>{initials(t.label)}</span>}
      <div className="f"><b>{t.label}</b><div className="dim xs">{t.needsProof ? "From your real transaction" : t.type.replaceAll("_", " ").toLowerCase()} <span className="tpts">· +{t.points}</span></div></div>
      {t.done ? <span className="ok">✓</span> : c.active === false ? <span className="pill xs notyet">Ended</span> : !me.hasPass ? <span className="pill xs">Get your Pass first</span> : t.needsProof ? (found[`${c.id}-${t.id}`] ?
        <button className="pill" style={{ borderColor: "var(--lime)" }} onClick={() => setSheet({ tx: found[`${c.id}-${t.id}`].next, title: `Get points: ${t.label}`, mode: isMe ? "wallet" : "ai" })}>Get my points</button> : null) :
        t.eligible === false ? <span className="pill xs notyet" title={t.detail}>{t.detail}</span> :
        <button className="pill" onClick={() => openAction("task", { campaignId: c.id, taskId: t.id }, t.label)}>Get my points</button>}
      {found[`${c.id}-${t.id}`] && !t.done && c.active !== false && <div className="found" style={{ width: "100%" }}>Found your {pt?.name || "ecosystem app"} transaction on BNB Chain ✓</div>}
      {pt && !t.done && c.active !== false && !found[`${c.id}-${t.id}`] && (
        <div className="tacts">
          <a className="pill" href={pt.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }} onClick={pwa ? ask(pt.url, pt.name) : undefined}>Open {pt.name} ↗</a>
          {STEP_SLUGS.includes(pt.slug) ? <button className="pill" onClick={() => copyPartner(pt)}>Copy for my AI</button> : pt.ai && <button className="pill" onClick={() => copyText(pt.ai)}>Copy for my AI</button>}
        </div>)}
      {t.needsProof && !t.done && c.active !== false && me.hasPass && !found[`${c.id}-${t.id}`] && (
        // We look for the tx on BNB Chain every 10 s (found[] above); pasting is the fallback, checked as soon as it is valid. Once opened it stays open.
        <div className="tproof">
          <p className="tchk" role="status"><span className="tchk-d" aria-hidden="true" />Checking your wallet on BNB Chain…</p>
          {proofOpen[`${c.id}-${t.id}`]
            ? <QuickField focus pick={pickTx} onValid={(v) => verifyProof(c, t, v)} placeholder="Tx hash or BscScan link" label="Transaction hash or BscScan link" bad="That is not a tx hash (0x + 64 characters)" />
            : <button type="button" className="tproof-o" onClick={() => setProofOpen((o) => ({ ...o, [`${c.id}-${t.id}`]: true }))}>Can&apos;t find it? Paste tx</button>}
        </div>)}
    </div>
  ); };

  // function declarations: hoisted, also used by the signed-out Home Screen shell above
  function questCard(c, i) {
    const n = c.tasks.filter((t) => t.done).length, total = c.tasks.length;
    const pts = c.tasks.reduce((x, t) => x + Number(t.points), 0);
    const st = c.badgeClaimed || (total && n === total) ? ["Done", "done"] : c.active === false ? ["Ended", "ended"] : n ? ["In progress", "prog"] : ["New", "new"];
    const pt = c.tasks.map((t) => partnerByTarget(t.target)).find(Boolean);
    return (<button key={c.id} className="qcard in" style={{ animationDelay: `${0.04 * i}s`, "--qc": pt && !/Explorer/.test(c.name) ? pt.color : "#C6FF3D" }} onClick={() => { setQuest(c.id); window.scrollTo(0, 0); }}>
      <span className="qtop"><QuestIcon c={c} /><span className={`st ${st[1]}`}>{st[0]}</span></span>
      <b>{c.name}</b>
      <span className="qd">{(c.tasks.find((t) => !t.done) || c.tasks[0])?.label}</span>
      <span className="dim xs"><Effort tasks={c.tasks} className="eff" /><span className="eff">+<span data-no-i18n>{pts}</span> pts</span>{c.badgeClaimed && <span className="eff">badge ✓</span>}</span>
      <span className="bar" style={{ display: "block" }}><i style={{ width: `${(100 * n) / Math.max(1, total)}%` }} /></span>
    </button>);
  }

  const passP = { address: addr, name: me.agentName, hasAgentId: me.hasAgentId, score: me.score, points: me.points, streak: me.checkIn.currentStreak, longest: me.checkIn.longestStreak, days: me.checkIn.totalDays, passId: me.passId, hasPass: me.hasPass, badgeCount: badges.length };
  const badgeIcons = badges.map((c) => <span key={c.id} title={c.name}><QuestIcon c={c} size={34} /></span>);
  const How = <div className="how in"><h3>How it works</h3><ol><li><i>1</i><span><b>Do the task</b><small>From the wallet that holds your Agent ID.</small></span></li><li><i>2</i><span><b>We check BNB Chain</b><small>Only real transactions count. Nothing to upload.</small></span></li><li><i>3</i><span><b>Get your points</b><small>One tap. Gas only.</small></span></li></ol></div>;
  let body;
  if (camp) {
    const n = camp.tasks.filter((t) => t.done).length;
    const pts = camp.tasks.reduce((s, t) => s + Number(t.points), 0);
    body = (<>
      <div className="nav"><button className="back" onClick={() => setQuest(null)}>←</button><span>Quest</span><HelpBtn /></div>
      <div className="scroll">
        <div className="qh in"><QuestIcon c={camp} size={64} /><div><div className="dim xs">ZeroBots quest</div><h2>{camp.name}</h2></div></div>
        <div className="chips in"><span className="ch l">+{pts} points</span><span className="ch">Badge: {camp.name}</span><span className="ch">{n}/{camp.tasks.length} done</span><Effort tasks={camp.tasks} className="ch" /><a className="ch" href={`/c/${camp.id}`}>Proof of real users ↗</a></div>
        {camp.active === false ? <div className="card in"><b>This campaign has ended</b><p className="mute s" style={{ marginTop: 4 }}>Points and badges already earned stay.</p></div> : How}
        {camp.tasks.map((t) => taskRow(t, camp))}
        {n === camp.tasks.length && camp.tasks.length > 0 && !camp.badgeClaimed && <button className="btn" onClick={() => openAction("claim", { campaignId: camp.id }, `Get the ${camp.name} badge`)}>Get my badge</button>}
        {camp.badgeClaimed && <div className="card row"><b>Badge collected</b><span className="ok">✓</span></div>}
        <NoValue />
      </div>
    </>);
  } else if (tab === "home") {
    const open = quests.filter((c) => ((!c.unlisted || c.id === quest) && c.tasks.some((t) => !t.done) || !c.badgeClaimed) && (c.active !== false || c.tasks.every((t) => t.done)));
    body = (<>
      <div className="hd uhd">
        <Avatar me={me} addr={addr} size={46} live />
        <div className="hiw"><div className="hi">gm, <b><a className="hname" href={`https://bscscan.com/address/${addr}`} target="_blank" rel="noopener noreferrer" title="Open this wallet on BscScan" onClick={standalone ? ask(`https://bscscan.com/address/${addr}`, "BscScan") : undefined}>{display(me, addr)}</a></b>{me.hasPass && <button type="button" className="hpass" aria-label="View my Human Pass" title="View my Human Pass" onClick={() => { setQuest(null); setTab("pass"); window.scrollTo(0, 0); }}><MIcon k="pass" s={18} /></button>}</div><div className="dim xs hsub">{me.agentName ? <><button type="button" className="hcopy" aria-label="Copy wallet address" title="Copy wallet address" onClick={copyAddr}>{short(addr)}</button>{me.hasAgentId !== false && <span className="hok" data-no-i18n>· Agent ID ✓</span>}</>
          : me.hasAgentId ? <><span className="idpill">Agent ID ✓</span><Term k="agentid" icon /></> : <span style={{ color: "var(--coral)" }}>No Agent ID</span>}</div></div>
        <button className="menub helpb" aria-label="ZeroBots AI" title="ZeroBots AI" onClick={() => dispatchEvent(new Event("zb:helper"))}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4" /><path d="M12 17.4h.01" /></svg></button>
        <button className="menub" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button></div>
      <div className="scroll">
        <InstallBanner />
        <div className="hstrip"><PassStrip p={passP} onOpen={() => goTab("pass")} /></div>
        <div className="hgrid">{!me.hasAgentId && <section className="bh in"><h2>This wallet can’t play yet</h2><div className="note">This wallet has no Binance Agent ID, so it can’t play. Your Agent ID is in your Binance Agentic Wallet: tap Log out and sign in with that wallet.</div><button type="button" className="btn ghost" onClick={logout}>Log out</button></section>}
        {me.hasAgentId && <DailyHub steps={combo || []} say={say} addr={addr}>{(hub) => {
          const checkedIn = me.checkIn.checkedInToday, step = nextStep({ hasPass: me.hasPass, checkedIn, isMe, steps: combo, hub });
          const checkin = () => openAction("checkin", {}, "Daily check-in");
          const next = {
            mint: { label: "Get my free Human Pass", onClick: () => openAction("mint", {}, "Get your free Human Pass") },
            checkin: { label: "Check in today", onClick: checkin },
            batch: { label: hub.batch, onClick: hub.copyNext },
            combo: { label: combo?.length ? <><span>Do today&apos;s steps</span><span className="hub-n" data-no-i18n>{combo.length}</span></> : "Start today\u2019s combo", onClick: openCombo },
            hub: { label: <><span>Open Daily Hub</span><span className="hub-n" data-no-i18n>{hub.left}</span></>, onClick: hub.open },
          }[step];
          return <TodayCard me={me} hub={hub} step={step} next={next} steps={combo} resetIn={resetIn} cost={COST} busy={busy}
            week={<Week streak={me.checkIn.currentStreak} today={checkedIn} />} claims={(combo || []).filter((x) => /quest/.test(x.summary)).length} openQuests={open.length}
            onQuests={() => goTab("quests")} onWallet={checkin} onLook={openCombo} />;
        }}</DailyHub>}
        <div className="hpassc"><ProfileCard live p={passP} badges={badgeIcons} /><button type="button" className="hpass-o" onClick={() => goTab("pass")} aria-label="Open my Human Pass card" /></div></div>
        {open.length > 0 && <div className="sec">Quests</div>}
        <div className="qgrid">{open.map((c, i) => questCard(c, i))}</div>
        {me.hasPass && me.isHuman && me.zbtestClaimed === false && (
          <button type="button" className="li qrow in" onClick={() => openAction("zbclaim", {}, "Claim 1000 ZBTEST")}><span className="f"><b>Claim 1000 ZBTEST</b><span className="dim xs">A test token that only verified humans can claim, once. No value, not for sale: it shows how any app can use the ZeroBots human check.</span></span><Chev /></button>)}
        <NoValue />
      </div>
    </>);
  } else if (tab === "quests") {
    body = (<>
      <div className="nav"><Link href="/" className="homepill" aria-label="Back to the ZeroBots home page" onClick={toHome}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg><span>Home</span></Link><span>Quests</span><HelpBtn /></div>
      <div className="scroll">
        {quests.length === 0 && <div className="empty"><img src="/3d/medal.webp" alt="" width="96" height="96" /><b>No live quests yet</b><span className="dim s">New quests appear here as ecosystem apps join.</span></div>}
        {quests.length > 0 && (() => { // owner 2026-12-16: Live / Completed / Ended as tabs side by side, so the page stays short (nothing removed)
          const shown = quests.filter((c) => !c.unlisted || c.id === quest);
          const isDone = (c) => c.badgeClaimed || (c.tasks.length > 0 && c.tasks.every((t) => t.done));
          const lists = { live: shown.filter((c) => !isDone(c) && c.active !== false), done: shown.filter(isDone), ended: shown.filter((c) => c.active === false && !isDone(c)) };
          const empty = { live: "You did every live quest. New ones appear here.", done: "No completed quests yet.", ended: "No ended quests yet." };
          const tabs = [["live", "Live"], ["done", "Completed"], ["ended", "Ended"]];
          const key = (e, i) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; const n = tabs[(i + d + 3) % 3][0]; setQtab(n); document.getElementById(`qt-${n}`)?.focus(); };
          const list = lists[qtab];
          return <>
            <div className="qtabs" role="tablist" aria-label="Quests">{tabs.map(([k, label], i) => <button key={k} id={`qt-${k}`} type="button" role="tab" aria-selected={qtab === k} aria-controls="qt-panel" tabIndex={qtab === k ? 0 : -1} className={`qtab${qtab === k ? " on" : ""}`} onClick={() => setQtab(k)} onKeyDown={(e) => key(e, i)}>{label} <span className="n" data-no-i18n>{lists[k].length}</span></button>)}</div>
            <div id="qt-panel" role="tabpanel" aria-labelledby={`qt-${qtab}`}>{list.length > 0 ? <div className="qgrid">{list.map((c, i) => questCard(c, i))}</div> : <p className="dim s c qempty">{empty[qtab]}</p>}</div>
            {How}
          </>;
        })()}
        <NoValue />
      </div>
    </>);
  } else if (tab === "explorer") {
    const ex = quests.find((c) => c.name === "Hackathon Explorer");
    const n = proofTasks.filter((t) => t.done).length, goal = proofTasks.length;
    body = (<>
      <div className="nav"><Link href="/" className="homepill" aria-label="Back to the ZeroBots home page" onClick={toHome}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg><span>Home</span></Link><span>Explorer</span><HelpBtn /></div>
      <div className="scroll">
        <div className="exg">{goal > 0 && <div className="card exh in"><div className="row"><div><b>Ecosystem Explorer</b><div className="dim xs">Use other apps on BNB Chain. Only real transactions count.</div></div><div className="cnt">{n}<span>/{goal}</span></div></div>
          <div className="bar lg"><i style={{ width: `${(100 * n) / goal}%` }} /></div>
          <div className="exl">{proofTasks.map((t) => { const pt = partnerByTarget(t.target); return pt && <button key={`${t.c.id}-${t.id}`} type="button" onClick={() => { setQuest(t.c.id); window.scrollTo(0, 0); }}><Tile p={pt} size={32} /><b data-no-i18n>{pt.name}</b>{t.done && <span className="l" aria-label="done">✓</span>}</button>; })}</div>
          <button type="button" className="btn sm ghost exq" onClick={() => goTab("quests")}>See ecosystem quests</button></div>}
        {ex && ex.tasks.every((t) => t.done) && !ex.badgeClaimed && <div className="card in"><b>You finished Hackathon Explorer</b><button className="btn sm" onClick={() => openAction("claim", { campaignId: ex.id }, "Get the Hackathon Explorer badge")}>Get my Explorer badge</button></div>}
        {proofTasks.length === 0 && (
          <div className="card in"><b>No live ecosystem quests right now</b><p className="mute s" style={{ marginTop: 4 }}>New ones appear here. Your points and badges stay.</p></div>
        )}
        {me.hasPass && proofTasks.some((t) => !t.done) && ReplyBox}</div>
        <NewToday />
        <NoValue />
      </div>
    </>);
  } else {
    body = (<>
      <div className="nav"><Link href="/" className="homepill" aria-label="Back to the ZeroBots home page" onClick={toHome}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg><span>Home</span></Link><span>Human Pass</span><HelpBtn /></div>
      <div className="scroll ptab">
        <div className="in p-card"><ProfileCard live p={passP} badges={badgeIcons} /></div>
        <div className="row p-act" style={{ gap: 10 }}>
          <button type="button" className="btn sm" style={{ marginTop: 0 }} onClick={() => setShare({ address: addr, text: `My HumanScore on @zero_bots is ${me.score}. One Agent ID, one player.` })}><ShareIcon /> Share my card</button>
          {me.passId > 0 && <a className="btn sm ghost" style={{ marginTop: 0 }} href={`https://bscscan.com/nft/${PASS_ADDR}/${me.passId}`} target="_blank" rel="noopener noreferrer" onClick={standalone ? ask(`https://bscscan.com/nft/${PASS_ADDR}/${me.passId}`, "BscScan") : undefined}><MIcon k="ext" s={16} /> View on BscScan</a>}
          <InstallButton className="btn sm ghost pinst" /></div>
        <section className="card in p-badges"><div className="row"><b>Badges</b><span className="dim xs" data-no-i18n>{badges.length}</span></div>
        {badges.length === 0 ? <div className="empty"><img src="/3d/medal.webp" alt="" width="88" height="88" /><b>No badges yet</b><span className="dim s">Finish a quest to collect your first badge.</span></div> :
          <div className="bgrid">{badges.map((c) => <div key={c.id} className="bdg c"><span style={{ display: "flex", justifyContent: "center" }}><QuestIcon c={c} size={48} /></span><div className="xs mute" style={{ marginTop: 6 }}>{c.name}</div></div>)}</div>}</section>
        <div className="p-ver"><VerifyWalletCard addr={addr} verified={localStorage.getItem("zb.verified") === addr} onLink={signInLink} say={say} /></div>
        <div className="card in half p-score"><div className="row"><b>How your score is made</b><a className="dim xs" href="https://bscscan.com/address/0x1dAD223E98580A1742020Ae0BAD2F1b310D50D5B#readContract" target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Public formula</a></div>
          <div className="sl"><span>Agent ID + Human Pass</span><b>+{b.agentIdAndPass || 0}</b></div>
          <div className="sl"><span>Check-in streak</span><b>+{b.streak || 0}</b></div>
          <div className="sl"><span>Badges</span><b>+{b.badges || 0}</b></div>
          <div className="sl"><span>Apps explored</span><b>+{b.dapps || 0}</b></div>
          <div className="sl"><span>Check-in days</span><b>+{b.days || 0}</b></div></div>
        {me.hasAgentId && <div className="p-clean"><CleanWallet addr={addr} say={say} /></div>}
        <details className="others in p-perks"><summary><span>HumanScore Perks <span className="dim xs">Coming soon</span></span></summary><div className="othersb"><Perks score={me.score} /></div></details>
        <Notes className="c" />
      </div>
    </>);
  }

  return (
    <div className="zm"><div className="col withnav">
      <div className="main">{body}</div>
      {<Tabs tab={camp ? "quests" : tab} addr={addr} me={me} logout={logout} go={goTab} copyAddr={copyAddr} />}
    </div>{ActionSheet}{Menu}{ShareSheet}{NoWallet}{Picker}{Leave}{Toast}</div>
  );
}
