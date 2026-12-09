"use client";
import { useEffect, useRef } from "react";

// Muted looping phone clip: MP4 first (iPhone Safari), WebM as fallback. Plays only while on screen.
export default function StepVideo({ f }) {
  const v = useRef(null);
  useEffect(() => {
    const el = v.current; if (!el || !("IntersectionObserver" in window)) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); }, { threshold: 0.3 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <video ref={v} poster={`/steps/${f}.webp`} controls muted playsInline loop preload="metadata" width="390" height="844">
      <source src={`/steps/${f}.mp4`} type="video/mp4" />
      <source src={`/steps/${f}.webm`} type="video/webm" />
    </video>
  );
}
