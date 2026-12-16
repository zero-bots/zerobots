"use client";
import { useEffect, useState } from "react";
import "./heroPhone.css";
import { TabIcon } from "./tabIcons";

// Landing hero phone: a realistic 9:19.5 phone whose screen plays 4 generic in-app scenes, one every 4 s.
// Hover pauses; reduced motion shows the first scene still. Elements are styled in their end state and animate FROM hidden,
// so with animation off everything is simply visible.
const SCENES = ["AI chat", "Home", "Quests", "Done"];
const STEP_MS = 4000;
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

const TERM = [
  ["$", "baw contract-call preview \\"],
  ["", "  --to 0xa924…0753 --data checkIn()"],
  ["ok", "✓ preview · value 0 BNB · gas ~0.00003"],
  ["ask", "AI: Execute step 1? (yes/no)"],
  ["me", "you: yes"],
  ["$", "baw contract-call execute \\"],
  ["", "  --requestId 7f3c…"],
  ["ok", "✓ confirmed on BNB Chain"],
];

function Status() {
  return (
    <div className="hp-status" aria-hidden="true">
      <b>9:41</b>
      <span className="hp-sicons">
        <svg width="17" height="11" viewBox="0 0 17 11"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
        <svg width="15" height="11" viewBox="0 0 15 11"><path d="M7.5 2.2c2.2 0 4.2.9 5.7 2.3l1.1-1.1A9.6 9.6 0 0 0 7.5.6 9.6 9.6 0 0 0 .7 3.4l1.1 1.1a8 8 0 0 1 5.7-2.3Zm0 3.2c1.3 0 2.5.5 3.4 1.4l1.1-1.1a6.3 6.3 0 0 0-9 0l1.1 1.1c.9-.9 2.1-1.4 3.4-1.4Zm0 3.2c-.5 0-.9.2-1.2.5L7.5 10.3l1.2-1.2c-.3-.3-.7-.5-1.2-.5Z" /></svg>
        <span className="hp-batt"><i /></span>
      </span>
    </div>
  );
}

function Tabs({ on }) {
  return (
    <nav className="hp-tabs" aria-hidden="true">
      {["Home", "Quests", "Explorer", "Pass"].map((t) => <span key={t} className={t === on ? "on" : ""}><TabIcon k={t.toLowerCase()} size={22} />{t}</span>)}
    </nav>
  );
}

function Chat() {
  return (
    <div className="hp-scene hp-chat">
      <div className="hp-chathd"><span className="hp-av" data-no-i18n>AI</span><div><b>Your AI</b><small>prepares · you approve</small></div></div>
      <div className="hp-msg me">Do my ZeroBots daily</div>
      <div className="hp-stack">
        <div className="hp-msg ai hp-typing"><i /><i /><i /></div>
        <div className="hp-msg ai hp-reply">On it. Your check-in, step by step:</div>
      </div>
      <div className="hp-term" dir="ltr" data-no-i18n>
        {TERM.map(([k, t], i) => (
          <div key={i} className={`hp-line ${k === "ok" || k === "ask" || k === "me" ? k : ""}`} style={{ "--i": i, "--n": t.length + 2 }}>
            {k === "$" && <span className="p">$ </span>}<span className="t">{t}</span>
          </div>
        ))}
        <span className="hp-cursor" />
      </div>
      <div className="hp-input"><span>Message your AI…</span><i>↑</i></div>
    </div>
  );
}

function Home() {
  const r = 46, c = 2 * Math.PI * r;
  return (
    <div className="hp-scene hp-home">
      <div className="hp-hi">gm, player 👋<small>Agent ID verified ✓</small></div>
      <div className="hp-card hp-score">
        <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
          <circle cx="56" cy="56" r={r} fill="none" stroke="#1B2029" strokeWidth="10" />
          <circle className="hp-arc" cx="56" cy="56" r={r} fill="none" stroke="#C6FF3D" strokeWidth="10" strokeLinecap="round"
            style={{ "--c": c, strokeDasharray: c, strokeDashoffset: c * 0.28 }} transform="rotate(-90 56 56)" />
        </svg>
        <div className="hp-num"><b>72</b><small>HumanScore</small></div>
      </div>
      <div className="hp-card">
        <div className="hp-row"><b>Daily check-in</b><span className="lime">6 days</span></div>
        <div className="hp-week">{DAYS.map((d, i) => <span key={i} className={i < 6 ? "on" : ""} style={{ "--i": i }}>{d}</span>)}</div>
      </div>
      <div className="hp-card hp-row hp-combo"><span className="hp-qi">⚡</span><div style={{ flex: 1 }}><b>Today's combo</b><small>2 steps · one message to your AI</small></div><span className="lime">→</span></div>
      <div className="hp-done">Checked in ✓</div>
    </div>
  );
}

function Quests() {
  const Q = [["Daily check-in", "Done ✓", 100], ["Ecosystem quest", "2 / 3", 66], ["Explorer badge", "1 / 3", 33]];
  return (
    <div className="hp-scene hp-quests">
      <div className="hp-title">Quests<small>Only real wallet actions count</small></div>
      {Q.map(([t, s, p], i) => (
        <div key={t} className="hp-card hp-q" style={{ "--i": i }}>
          <div className="hp-row"><span className="hp-qi">{["✓", "⇄", "★"][i]}</span><b>{t}</b><span className={p === 100 ? "lime" : "dim"}>{s}</span></div>
          <div className="hp-bar"><i style={{ width: `${p}%`, "--i": i }} /></div>
        </div>
      ))}
      <div className="hp-card hp-row hp-week-sum"><b>This week</b><span className="lime">+120 pts</span><span className="dim">· 3 badges</span></div>
    </div>
  );
}

function Done() {
  return (
    <div className="hp-scene hp-badge">
      <div className="hp-confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--a": `${i * 26}deg`, "--d": `${70 + (i % 4) * 22}px`, "--h": i % 3 }} />)}</div>
      <div className="hp-medal"><span>✓</span></div>
      <b className="hp-plus">+30</b>
      <div className="hp-ver">verified on-chain</div>
      <div className="hp-txchip">tx 0x5be1…9a2c ↗</div>
    </div>
  );
}

const VIEWS = [Chat, Home, Quests, Done];
const TAB = ["Home", "Home", "Quests", "Pass"];

export default function HeroPhone() {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0); // bumps on a dot click so the 4 s timer restarts
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => { setStill(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (paused || still) return;
    const t = setTimeout(() => setI((x) => (x + 1) % SCENES.length), STEP_MS);
    return () => clearTimeout(t);
  }, [i, n, paused, still]);
  const View = VIEWS[i];
  return (
    <div className="hp" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="hp-frame">
        <span className="hp-sb hp-sb1" /><span className="hp-sb hp-sb2" /><span className="hp-sb hp-sb3" /><span className="hp-sb hp-sb4" />
        <div className="hp-screen" aria-label={`Example screen: ${SCENES[i]}`} role="img">
          <span className="hp-island" />
          <Status />
          <View key={i} />
          <Tabs on={TAB[i]} />
          <span className="hp-home-ind" />
        </div>
      </div>
      <div className="hp-dots">
        {SCENES.map((s, k) => <button key={s} type="button" aria-label={`Show ${s}`} aria-current={k === i} className={k === i ? "on" : ""} onClick={() => { setI(k); setN((x) => x + 1); }}><i /></button>)}
      </div>
    </div>
  );
}
