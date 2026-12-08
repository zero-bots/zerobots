"use client";
import { useEffect, useRef } from "react";

// Shared behaviour of every popup (sheet, drawer): iOS-safe scroll lock, Esc, and the phone's Back button closes it.
// One history entry for the whole stack of open popups; a popup replaced by another one does not pop the page.
const stack = []; // close functions, top last
let pushed = false, ignorePop = false, savedY = 0, locked = false, leaving = null;

function lock(on) {
  if (on === locked) return;
  locked = on;
  const b = document.body.style;
  if (on) { savedY = scrollY; Object.assign(b, { position: "fixed", top: `-${savedY}px`, left: "0", right: "0", width: "100%" }); }
  else { Object.assign(b, { position: "", top: "", left: "", right: "", width: "" }); scrollTo(0, savedY); }
}
if (typeof window !== "undefined") {
  addEventListener("popstate", () => {
    if (ignorePop) { ignorePop = false; leaving?.(); return; }
    if (!pushed) return;
    pushed = false;
    stack.at(-1)?.();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && stack.length) stack.at(-1)(); });
  // A link tapped inside a popup: closing the popup pops our history entry (history.back), which raced the link's own
  // navigation and cancelled it (iPhone Safari: menu links did nothing). So: hold the tap, close every popup, pop the
  // entry, unlock the scroll, and only then replay the tap so the link navigates (or scrolls to its #anchor) normally.
  addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || !stack.length || a.dataset.zbReplay || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== "_self") || a.hasAttribute("download") || a.origin !== location.origin) return;
    e.preventDefault(); e.stopPropagation();
    let done = false;
    const go = () => {
      if (done) return; done = true; leaving = null;
      lock(false);
      a.dataset.zbReplay = "1"; a.click(); delete a.dataset.zbReplay;
    };
    [...stack].reverse().forEach((f) => f());
    // Next's router restores the page on that popstate too, so replay a moment after it (600 ms fallback if no popstate).
    if (pushed) { pushed = false; ignorePop = true; leaving = () => setTimeout(go, 80); history.back(); setTimeout(go, 600); }
    else go();
  }, true);
}

export function useOverlay(open, onClose) {
  const cb = useRef(onClose); cb.current = onClose;
  useEffect(() => {
    if (!open) return;
    const close = () => cb.current?.();
    if (!stack.length) lock(true);
    stack.push(close);
    if (!pushed) { history.pushState({ ...(history.state || {}), zbOverlay: 1 }, ""); pushed = true; }
    return () => {
      stack.splice(stack.indexOf(close), 1);
      setTimeout(() => { // wait a tick: a popup that replaces this one keeps the history entry and the lock
        if (stack.length) return;
        lock(false);
        if (pushed) { pushed = false; ignorePop = true; history.back(); }
      }, 0);
    };
  }, [open]);
}
