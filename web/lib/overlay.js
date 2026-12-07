"use client";
import { useEffect, useRef } from "react";

// Shared behaviour of every popup (sheet, drawer): iOS-safe scroll lock, Esc, and the phone's Back button closes it.
// One history entry for the whole stack of open popups; a popup replaced by another one does not pop the page.
const stack = []; // close functions, top last
let pushed = false, ignorePop = false, savedY = 0;

function lock(on) {
  const b = document.body.style;
  if (on) { savedY = scrollY; Object.assign(b, { position: "fixed", top: `-${savedY}px`, left: "0", right: "0", width: "100%" }); }
  else { Object.assign(b, { position: "", top: "", left: "", right: "", width: "" }); scrollTo(0, savedY); }
}
if (typeof window !== "undefined") {
  addEventListener("popstate", () => {
    if (ignorePop) { ignorePop = false; return; }
    if (!pushed) return;
    pushed = false;
    stack.at(-1)?.();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && stack.length) stack.at(-1)(); });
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
