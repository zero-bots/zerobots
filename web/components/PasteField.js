"use client";
import { useRef, useState } from "react";

// Input (or textarea) with a "Paste" pill inside on the right. Paste reads the clipboard, fills the field and, when pick() finds a
// valid value in the text, calls onValid(value) at once (Verify / sign in). With a value in the field the pill becomes "Clear ✕".
// No clipboard permission (Firefox, iOS without a tap gesture, http): focus the field and show the keyboard hint instead.
export const pickTx = (s) => s.match(/0x[0-9a-fA-F]{64}/)?.[0] || null;
export const pickAddr = (s) => s.match(/0x[0-9a-fA-F]{40}(?![0-9a-fA-F])/)?.[0] || null;

const ClipIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="8" y="3" width="8" height="4" rx="1" /><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
  </svg>
);

export default function PasteField({ value, onChange, pick, onValid, textarea, wrapStyle, className = "inp", ref: outerRef, ...rest }) {
  const ref = useRef(null);
  const [hint, setHint] = useState(false);
  const paste = async () => {
    let t = "";
    try { t = (await navigator.clipboard.readText()).trim(); } catch {}
    if (!t) { setHint(true); ref.current?.focus(); return; }
    setHint(false);
    const v = pick ? pick(t) : null;
    onChange(v || t);
    if (v && onValid) onValid(v);
  };
  const Tag = textarea ? "textarea" : "input";
  return (
    <div className={`pf${textarea ? " ta" : ""}`} style={wrapStyle}>
      <Tag ref={(el) => { ref.current = el; if (outerRef) outerRef.current = el; }} className={className} value={value} onChange={(e) => { setHint(false); onChange(e.target.value); }} autoComplete="off" spellCheck="false" {...rest} />
      {value
        ? <button type="button" className="pfb" onClick={() => { onChange(""); ref.current?.focus(); }} aria-label="Clear the field">Clear ✕</button>
        : <button type="button" className="pfb on" onClick={paste} aria-label="Paste from clipboard"><ClipIcon /> Paste</button>}
      {hint && <span className="pfh" role="status">{matchMedia("(pointer: coarse)").matches ? "Long-press the field and tap Paste" : "Press Ctrl+V to paste"}</span>}
    </div>
  );
}
