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

// Endpoints as one table (method · path · returns); "Try it" runs the live API and shows the JSON under the table.
export function ApiTable({ rows }) {
  const [out, setOut] = useState(null);
  const run = async (url) => {
    setOut({ url, text: "…" });
    try { const r = await fetch(url); const t = await r.text(); let v = t; try { v = JSON.stringify(JSON.parse(t), null, 2); } catch {} setOut({ url, text: v }); }
    catch (e) { setOut({ url, text: String(e) }); }
  };
  return (
    <>
      <div className="tbl api" tabIndex={0} role="region" aria-label="API endpoints"><table className="stk">
        <thead><tr><th>Method</th><th>Path</th><th>Returns</th><th><span className="sr">Try</span></th></tr></thead>
        <tbody>{rows.map(([m, path, what, demo]) => (
          <tr key={path}><td data-l="Method"><span className={`m ${m}`}>{m}</span></td><td data-l="Path" dir="ltr"><code>{path}</code></td><td data-l="Returns">{what}</td>
            <td>{demo ? <button type="button" className="cp" onClick={() => run(demo)}>{out?.url === demo && out.text === "…" ? "Running…" : "Try it"}</button> : <span className="dim">POST</span>}</td></tr>))}
        </tbody>
      </table></div>
      {out && out.text !== "…" && <div className="codeb"><div className="cbar"><span dir="ltr">GET {out.url.split("?")[0]}</span><button type="button" className="cp" onClick={() => setOut(null)}>Close</button></div><pre className="json" dir="ltr">{out.text}</pre></div>}
    </>
  );
}

// Sticky table of contents: grouped links, the section in view is highlighted. On mobile it is a chip bar.
export function TocNav({ groups }) {
  const [cur, setCur] = useState(groups[0][1][0][0]);
  const nav = useRef(null);
  useEffect(() => {
    const ids = groups.flatMap(([, l]) => l.map(([id]) => id));
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver((es) => {
      const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setCur(vis.target.id);
    }, { rootMargin: "-110px 0px -60% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [groups]);
  useEffect(() => { // keep the active chip visible on mobile
    const a = nav.current?.querySelector(`a[href="#${cur}"]`);
    if (a && nav.current.scrollWidth > nav.current.clientWidth) nav.current.scrollTo({ left: a.offsetLeft - 20, behavior: "smooth" });
  }, [cur]);
  return (
    <nav className="toc" aria-label="On this page" ref={nav}>
      <b>On this page</b>
      {groups.map(([g, l]) => (
        <div key={g} className="tg"><span className="tgh">{g}</span>
          {l.map(([id, t]) => <a key={id} href={`#${id}`} className={cur === id ? "on" : ""} aria-current={cur === id ? "location" : undefined}>{t}</a>)}
        </div>))}
    </nav>);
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
