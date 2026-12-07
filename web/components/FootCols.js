"use client";
import { useEffect, useState } from "react";

// Footer link columns: open on wide screens, tap-to-open accordions on phones.
export default function FootCols({ cols }) {
  const [wide, setWide] = useState(true);
  useEffect(() => { const m = matchMedia("(min-width: 720px)"); const f = () => setWide(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return (
    <div className="ft-cols">
      {cols.map(([h, links]) => (
        <details key={h + wide} className="ft-col" open={wide || undefined}>
          <summary>{h}<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></summary>
          <ul>{links.map(([href, t]) => <li key={t}><a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{t}</a></li>)}</ul>
        </details>))}
    </div>);
}
