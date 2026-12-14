"use client";
import { useEffect, useRef, useState } from "react";

// Sign-in fields without a Go button: a valid value (pasted or typed) signs in by itself after 300 ms.
// QuickField: input with a 36px icon-only Paste button inside its right edge. PasteRow: one 64px row (icon, title, one-line hint)
// that opens the field (always shown with its title, so it is clear what goes in it).

export const ClipIcon = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="8" y="3" width="8" height="4" rx="1" /><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
  </svg>
);

const readClip = async () => { try { return (await navigator.clipboard.readText()).trim(); } catch { return ""; } };

export function QuickField({ pick, onValid, placeholder, label, bad, init = "", focus = false }) {
  const [v, setV] = useState(init);
  const [err, setErr] = useState("");
  const [hint, setHint] = useState(false);
  const ref = useRef(null), last = useRef(""), t = useRef(0);
  const check = (val, now) => {
    clearTimeout(t.current);
    const run = () => {
      const x = pick(val);
      if (x) { setErr(""); if (x !== last.current) { last.current = x; onValid(x); } }
      else setErr(val.trim() ? bad : "");
    };
    if (now) run(); else t.current = setTimeout(run, 300);
  };
  useEffect(() => { if (init) check(init, true); if (focus) ref.current?.focus(); return () => clearTimeout(t.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const paste = async () => {
    const s = await readClip();
    if (!s) { setHint(true); ref.current?.focus(); return; }
    setHint(false); setV(s); check(s, true);
  };
  return (
    <form className="qf" onSubmit={(e) => { e.preventDefault(); check(v, true); }}>
      <div className="qf-w">
        <input ref={ref} className="inp" value={v} onChange={(e) => { setHint(false); setV(e.target.value); check(e.target.value); }} placeholder={placeholder} aria-label={label} aria-invalid={!!err} autoComplete="off" autoCapitalize="off" spellCheck="false" enterKeyHint="go" />
        <button type="button" className="qf-p" onClick={paste} aria-label="Paste from clipboard"><ClipIcon /></button>
      </div>
      {err ? <span className="qf-e" role="alert">{err}</span> : hint && <span className="qf-h" role="status">{matchMedia("(pointer: coarse)").matches ? "Long-press the field and tap Paste" : "Press Ctrl+V to paste"}</span>}
    </form>
  );
}

// A row (icon tile, title, hint, chevron) that opens a field; defOpen shows the field from the start.
export function PasteRow({ icon, title, hint, pick, onValid, placeholder, label, bad, openRef, defOpen = false }) {
  const [open, setOpen] = useState(defOpen);
  const tapped = useRef(false);
  const show = () => { tapped.current = true; setOpen(true); };
  if (openRef) openRef.current = show;
  return (
    <div className={`sgr${open ? " on" : ""}`}>
      <div className="sgr-r">
        <button type="button" className="sgr-hd" onClick={() => (open ? setOpen(false) : show())} aria-expanded={open}>
          <span className="sgr-ic" aria-hidden="true">{icon}</span>
          <span className="sgr-t"><b>{title}</b><small>{hint}</small></span>
          <span className={`sgr-ch${open ? " up" : ""}`} aria-hidden="true"><svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 2l6 6-6 6" /></svg></span>
        </button>
      </div>
      {open && <div className="sgr-b"><QuickField focus={tapped.current} pick={pick} onValid={onValid} placeholder={placeholder} label={label} bad={bad} /></div>}
    </div>
  );
}

// Row that opens content (or runs onClick) instead of a field.
export function ChevronRow({ icon, title, hint, onClick, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`sgr${open ? " on" : ""}`}>
      <div className="sgr-r">
        <button type="button" className="sgr-hd" onClick={onClick || (() => setOpen(!open))} aria-expanded={onClick ? undefined : open}>
          <span className="sgr-ic" aria-hidden="true">{icon}</span>
          <span className="sgr-t"><b>{title}</b><small>{hint}</small></span>
          <span className={`sgr-ch${open ? " up" : ""}`} aria-hidden="true"><svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 2l6 6-6 6" /></svg></span>
        </button>
      </div>
      {open && <div className="sgr-b">{children}</div>}
    </div>
  );
}
