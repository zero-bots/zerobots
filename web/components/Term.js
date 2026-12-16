"use client";
// Tap-to-explain: a word with a small (i) that opens a short plain explanation. Text is English; the page translator
// (components/Lang.js) shows it in the site language from lib/i18n-dict.js. Closes on a second tap, outside tap or Esc.
import { useEffect, useId, useRef, useState } from "react";
import "./term.css";

export const TERMS = {
  agentid: ["Agent ID", "A Binance Agent ID is a free ID on BNB Chain for your Agentic Wallet. It can't be sent or sold, so one Agent ID is one real player."],
  pass: ["Human Pass", "Your free ZeroBots pass, kept in your wallet. Only a wallet with an Agent ID can get one. It opens check-ins and quests."],
  score: ["HumanScore", "A 0–100 score on BNB Chain from your Agent ID, pass, check-in streak, badges and real app use. Any app can read it to keep bots out."],
  hub: ["Daily Hub", "One message that does today's check-ins in many ecosystem apps on BNB Chain. Your AI asks you before each step."],
  soulbound: ["Soulbound", "Soulbound means it stays in your wallet for good: nobody can sell it or send it to another wallet."],
};

export default function Term({ k, children, icon = false, className = "" }) { // icon: only the (i) button, next to existing text
  const [open, setOpen] = useState(false);
  const box = useRef(null), id = useId();
  useEffect(() => {
    if (!open) return;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("pointerdown", out); addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); };
  }, [open]);
  const [name, text] = TERMS[k] || [];
  if (!text) return children ?? null;
  return (
    <span className={`term ${className}`} ref={box}>
      {icon ? null : children ?? <span data-no-i18n>{name}</span>}
      <button type="button" className="term-b" aria-expanded={open} aria-controls={id} aria-label={`What is ${name}?`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(!open); }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M12 11v6M12 7.5h.01" /></svg>
      </button>
      {open && <span className="term-p" id={id} role="tooltip"><b data-no-i18n>{name}</b><span>{text}</span></span>}
    </span>);
}
