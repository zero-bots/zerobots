"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { inApp, appHome } from "../lib/inapp";

const TITLE = { "/create": "Create a campaign", "/agents": "For agents", "/judges": "For judges", "/humans": "Real Humans Board", "/status": "Status", "/security": "Security", "/contracts": "Contracts", "/from-galxe": "From Galxe", "/demo": "Demo", "/brand": "Brand kit", "/": "Guide" };

// App top bar for website pages opened inside the app (see lib/inapp.js). Hidden by CSS unless html[data-inapp].
export default function InAppBar() {
  const path = usePathname();
  const [on, setOn] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const q = /[?&]in=app/.test(location.search);
    if (appHome(path, q)) { router.replace("/app"); return; }
    const y = inApp(path, q);
    setOn(y);
    if (y) document.documentElement.dataset.inapp = "1"; else delete document.documentElement.dataset.inapp;
  }, [path]);
  if (!on) return null;
  const title = TITLE[path] || (path.startsWith("/u/") ? "ZeroBots card" : path.startsWith("/c/") ? "Campaign" : "ZeroBots");
  // Back always lands on the app: history.back() could reach a page outside /app (or leave the installed app).
  const back = (e) => { e.preventDefault(); router.push("/app"); };
  return (
    <div className="iab" role="banner">
      <a href="/app" className="iab-b" aria-label="Back" onClick={back}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </a>
      <b>{title}</b>
    </div>
  );
}
