"use client";
import { useEffect, useRef, useState } from "react";
import { LANGS, COL } from "../lib/i18n";

// Simple dictionary translation of the rendered page: every text node (and placeholder / aria-label / title) whose
// trimmed text is a dictionary key is swapped; a MutationObserver keeps doing it as React updates the page.
// The original English is kept per node, so switching languages (or back to English) needs no reload.
let dict = null, lang = "en", obs = null;
const orig = new WeakMap(), origAttr = new WeakMap();
const ATTRS = ["placeholder", "aria-label", "title"];
const SKIP = "script,style,code,pre,textarea,.mono,.code,.hp-term,.json,.msg,.cr-pre,[data-no-i18n]";
const tr = (s) => { const k = s.trim(); const row = k && dict?.[k]; return row?.[COL[lang]] ? s.replace(k, row[COL[lang]]) : null; };

function textNode(n) {
  if (!n.parentElement || n.parentElement.closest(SKIP)) return;
  if (!orig.has(n)) { if (!/[A-Za-z]/.test(n.nodeValue)) return; orig.set(n, n.nodeValue); }
  const en = orig.get(n), v = lang === "en" ? en : tr(en) ?? en;
  if (n.nodeValue !== v) n.nodeValue = v;
}
function element(e) {
  if (e.closest(SKIP)) return;
  let o = origAttr.get(e);
  for (const a of ATTRS) {
    const cur = e.getAttribute(a); if (cur == null) continue;
    if (!o) { o = {}; origAttr.set(e, o); }
    if (!(a in o) || (cur !== o[a] && cur !== tr(o[a]))) o[a] = cur; // React changed it: new English source
    const v = lang === "en" ? o[a] : tr(o[a]) ?? o[a];
    if (cur !== v) e.setAttribute(a, v);
  }
}
function walk(root) {
  if (root.nodeType === 3) return textNode(root);
  if (root.nodeType !== 1) return;
  element(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? textNode(n) : element(n);
}

// Tab title "Page · ZeroBots": each part is translated on its own; follows title changes made by the page.
let titleEn = null, tObs = null;
const trTitle = (s) => s.split(" · ").map((p) => tr(p) ?? p).join(" · ");
function doTitle() {
  const cur = document.title;
  if (titleEn == null || (cur !== titleEn && cur !== trTitle(titleEn))) titleEn = cur;
  const v = lang === "en" || !dict ? titleEn : trTitle(titleEn);
  if (cur !== v) document.title = v;
}
export async function setLang(c) {
  lang = LANGS.some((l) => l.c === c) ? c : "en";
  try { localStorage.setItem("zb.lang", lang); } catch {}
  const h = document.documentElement;
  h.lang = lang; h.dir = LANGS.find((l) => l.c === lang)?.rtl ? "rtl" : "ltr";
  if (lang !== "en" && !dict) dict = (await import("../lib/i18n-dict")).default;
  obs?.disconnect();
  walk(document.body);
  doTitle(); if (!tObs) { tObs = new MutationObserver(() => doTitle()); tObs.observe(document.head, { subtree: true, childList: true, characterData: true }); }
  obs = new MutationObserver((ms) => {
    obs.disconnect();
    for (const m of ms) {
      if (m.type === "characterData") { if (m.target.nodeValue !== (lang === "en" ? orig.get(m.target) : tr(orig.get(m.target) || ""))) orig.set(m.target, m.target.nodeValue); textNode(m.target); }
      else if (m.type === "attributes") element(m.target);
      else m.addedNodes.forEach(walk);
    }
    obs.observe(document.body, OBS);
  });
  obs.observe(document.body, OBS);
  h.classList.remove("i18n-wait");
  dispatchEvent(new Event("zb:lang"));
}
const OBS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS };

// Mounted once (app/layout.js): applies the saved / ?lang= language after hydration.
export function LangInit() {
  useEffect(() => { const c = document.documentElement.lang; if (c && c !== "en") setLang(c); }, []);
  return null;
}

const Globe = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /></svg>;

// Globe button + small list of all 7 languages.
export default function LangPicker({ className = "", up = false }) {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState("en");
  const box = useRef(null);
  useEffect(() => {
    const sync = () => setCur(document.documentElement.lang || "en"); sync();
    addEventListener("zb:lang", sync); return () => removeEventListener("zb:lang", sync);
  }, []);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const k = (e) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", off); addEventListener("keydown", k);
    return () => { removeEventListener("pointerdown", off); removeEventListener("keydown", k); };
  }, [open]);
  return (
    <div className={`lp ${className}`} ref={box} data-no-i18n>
      <button type="button" className="lp-b" aria-haspopup="listbox" aria-expanded={open} aria-label="Language" onClick={() => setOpen((o) => !o)}>
        <Globe /><span>{cur.toUpperCase()}</span><svg className="lp-cv" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <ul className={`lp-l${up ? " up" : ""}`} role="listbox" aria-label="Language">
          {LANGS.map((l) => (
            <li key={l.c}><button type="button" role="option" aria-selected={cur === l.c} lang={l.c} onClick={() => { setOpen(false); setLang(l.c); }}>
              {l.n}{cur === l.c && <span aria-hidden="true">✓</span>}</button></li>))}
        </ul>)}
    </div>);
}
