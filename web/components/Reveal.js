"use client";
import { useEffect } from "react";

// Orchestrated entrance (.ld, uses --d delay) + scroll-linked blur->sharp reveal (.sr) + frosted header.
export default function Reveal() {
  useEffect(() => {
    const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hd = document.getElementById("hd");
    // Hero parallax: 3D objects drift a little with the mouse (desktop, motion allowed).
    const stage = document.querySelector(".stage");
    const onMove = (ev) => { stage.style.setProperty("--mx", (ev.clientX / innerWidth - 0.5).toFixed(3)); stage.style.setProperty("--my", (ev.clientY / innerHeight - 0.5).toFixed(3)); };
    const par = stage && !rm && matchMedia("(pointer: fine)").matches;
    if (par) addEventListener("mousemove", onMove, { passive: true });
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const apply = (p, e) => {
      p = ease(Math.max(0, Math.min(1, p)));
      e.style.opacity = p;
      e.style.filter = p >= 1 ? "none" : `blur(${(12 * (1 - p)).toFixed(2)}px)`;
      e.style.transform = p >= 1 ? "none" : `translateY(${(40 * (1 - p)).toFixed(1)}px) scale(${(0.97 + 0.03 * p).toFixed(4)})`;
    };
    let ticking = false;
    const frame = () => {
      ticking = false;
      hd && hd.classList.toggle("solid", scrollY > 120);
      const vh = innerHeight;
      document.querySelectorAll(".sr").forEach((e) => apply(rm ? 1 : (vh - e.getBoundingClientRect().top - 40) / (vh * 0.32), e));
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    const ld = [...document.querySelectorAll(".ld")];
    const start = performance.now();
    const tick = (n) => {
      ld.forEach((e) => {
        const d = parseFloat(getComputedStyle(e).getPropertyValue("--d")) * 1000 || 0;
        apply(rm ? 1 : (n - start - d) / 900, e);
      });
      if (n - start < 2500) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    frame();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); if (par) removeEventListener("mousemove", onMove); };
  }, []);
  return null;
}
