"use client";
import { useEffect, useState } from "react";

// iPhone-style switch: moon = dark (default look), sun = light. First visit follows the device setting; a tap is remembered (zb.theme).
// The <head> script in app/layout.js sets data-theme before paint, so there is no flash.
export const THEME_SCRIPT = `try{var t=localStorage.getItem("zb.theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t;var c=t==="light"?"#F6F7F9":"#0B0E11",f=function(){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",c);var b=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(b)b.setAttribute("content",t==="light"?"default":"black-translucent")};f();document.addEventListener("DOMContentLoaded",f);if(navigator.standalone||matchMedia("(display-mode: standalone)").matches)document.documentElement.classList.add("pwa")}catch(e){}`; // .pwa: opened from the Home Screen (iOS has navigator.standalone)

export default function ThemeToggle({ className = "", icon = false }) {
  const [t, setT] = useState(null);
  useEffect(() => { setT(document.documentElement.dataset.theme || "dark"); }, []);
  const flip = () => {
    const n = t === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = n;
    try { localStorage.setItem("zb.theme", n); } catch {}
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", n === "light" ? "#F6F7F9" : "#0B0E11")); // Safari top bar / status bar follow the page theme
    setT(n);
  };
  const light = t === "light";
  // icon: a 36px round button (header), same size and border as the language pill; sun/moon crossfade
  if (icon) return (
    <button type="button" aria-pressed={light} aria-label="Light theme" title={light ? "Switch to dark" : "Switch to light"} className={`thb ${light ? "on" : ""} ${className}`} onClick={flip} suppressHydrationWarning>
      <svg className="thb-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
      <svg className="thb-moon" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z" /></svg>
    </button>);
  return (
    <button type="button" role="switch" aria-checked={light} aria-label="Light theme" title={light ? "Switch to dark" : "Switch to light"} className={`tgl ${light ? "on" : ""} ${className}`} onClick={flip} suppressHydrationWarning>
      <span className="tgl-k" aria-hidden="true">
        {light
          ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
          : <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z" /></svg>}
      </span>
    </button>
  );
}
