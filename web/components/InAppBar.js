"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { inApp } from "../lib/inapp";

const TITLE = { "/create": "Create a campaign", "/agents": "For agents", "/judges": "For judges", "/humans": "Real Humans Board", "/status": "Status", "/security": "Security", "/contracts": "Contracts", "/from-galxe": "From Galxe", "/demo": "Demo", "/": "Guide" };

// App top bar for website pages opened inside the app (see lib/inapp.js). Hidden by CSS unless html[data-inapp].
export default function InAppBar() {
  const path = usePathname();
  const [on, setOn] = useState(false);
  useEffect(() => {
    const y = inApp(path, /[?&]in=app/.test(location.search));
    setOn(y);
    if (y) document.documentElement.dataset.inapp = "1"; else delete document.documentElement.dataset.inapp;
  }, [path]);
  if (!on) return null;
  const title = TITLE[path] || (path.startsWith("/u/") ? "ZeroBots card" : path.startsWith("/c/") ? "Campaign" : "ZeroBots");
  const back = (e) => { if (document.referrer.startsWith(location.origin) && history.length > 1) { e.preventDefault(); history.back(); } };
  return (
    <div className="iab" role="banner">
      <a href="/app" className="iab-b" aria-label="Back" onClick={back}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </a>
      <b>{title}</b>
    </div>
  );
}
