"use client";
import { useState, useEffect, useRef } from "react";
import { copy } from "../../lib/copy";

export function CopyBtn({ text, big }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className={`cp${big ? " big" : ""}${ok ? " ok" : ""}`} aria-label="Copy"
      onClick={() => copy(text).then((y) => { if (y) { setOk(true); setTimeout(() => setOk(false), 1600); } })}>
      {ok ? "copied ✓" : "Copy"}
    </button>
  );
}

export function TryIt({ url }) {
  const [out, setOut] = useState(null);
  const run = async () => {
    setOut("…");
    try { const r = await fetch(url); const t = await r.text(); try { setOut(JSON.stringify(JSON.parse(t), null, 2)); } catch { setOut(t); } }
    catch (e) { setOut(String(e)); }
  };
  return (
    <>
      <button type="button" className="btn sm ghost try" onClick={run}>{out === "…" ? "Running…" : "Try it"}</button>
      {out && out !== "…" && <pre className="json">{out}</pre>}
    </>
  );
}

// Runs the real public embed.js so the preview is exactly what builders get.
export function EmbedPreview({ address }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current; if (!el || el.childElementCount) return;
    const sc = document.createElement("script"); sc.src = "/embed.js"; sc.dataset.address = address; el.appendChild(sc);
  }, [address]);
  return <div className="embed" ref={box} />;
}
