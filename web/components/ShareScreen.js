"use client";
import { useEffect, useRef, useState } from "react";
import { copy as copyClip } from "../lib/copy";
import { useOverlay } from "../lib/overlay";
import { SOCIAL } from "./Social";
import { ownTok } from "./AiSignIn";
import "./shareScreen.css";

// Full-screen share view, opened only from a Share button: the player's collectible card (portrait PNG from /api/card),
// a row of round actions (Copy link, X, Save image, More) and a "More" bottom sheet with every way to share.
const I = {
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  save: <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />,
  more: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
  share: <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />,
  wide: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 14l3-3 3 3 2-2 2 2" /></>,
};
const Ico = ({ k }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[k]}</svg>;
const Brand = ({ k }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={SOCIAL.find((s) => s.k === k).d} /></svg>;

// s: { address, text, tx?, title?, sub? }
export default function ShareScreen({ s, onClose, onPlay, onPass }) {
  const [more, setMore] = useState(false);
  const [note, setNote] = useState("");
  const [loaded, setLoaded] = useState(false);
  // owner token from a verified sign-in on this device: only then does the card show the player's own Agent ID name
  const tok = typeof window !== "undefined" ? ownTok(s.address) : "";
  const q = `address=${s.address}${s.tx ? `&tx=${s.tx}` : ""}${tok ? `&own=${tok}` : ""}`;
  const story = `/api/card?${q}&f=story`, wide = `/api/card?${q}`;
  const url = `https://zerobots.network/u/${s.address}`;
  const xUrl = `https://x.com/intent/post?text=${encodeURIComponent(s.text)}&url=${encodeURIComponent(url)}`;
  const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(s.text)}`;
  const flash = (t) => { setNote(t); setTimeout(() => setNote(""), 2200); };
  const copy = () => copyClip(url).then((y) => flash(y ? "Link copied ✓" : "Copy blocked: long-press the link"));
  // Save image: the PNG is fetched when the screen opens, so the tap can call navigator.share right away (iOS: "Save Image" in the
  // share sheet, the page never changes). No file share: a blob download (desktop, Android) or an in-page viewer to long-press (iOS).
  const blobs = useRef({});
  const getBlob = (u) => (blobs.current[u] ||= fetch(u).then((r) => r.blob()));
  useEffect(() => { getBlob(story).catch(() => {}); }, [story]);
  const [view, setView] = useState(null);
  const save = async (u = story, name = "zerobots-card.png") => {
    try {
      const f = new File([await getBlob(u)], name, { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; }
      if (/iP(hone|ad|od)/.test(navigator.userAgent)) { setView(URL.createObjectURL(f)); return; }
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: name });
      document.body.append(a); a.click(); a.remove(); flash("Image saved ✓");
    } catch (e) { if (e?.name !== "AbortError") setView(u); }
  };
  const native = async () => {
    try {
      const f = new File([await getBlob(story)], "zerobots-card.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f], text: `${s.text} ${url}` });
      if (navigator.share) return await navigator.share({ text: s.text, url });
      copy();
    } catch {}
  };
  // Holo sheen that follows the pointer (desktop) or the phone's tilt; iOS asks for motion access on the first tap.
  const card = useRef(null);
  useEffect(() => {
    const el = card.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const set = (x, y) => { el.style.setProperty("--mx", x.toFixed(3)); el.style.setProperty("--my", y.toFixed(3)); };
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const move = (e) => { const r = el.getBoundingClientRect(); set(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)); };
    const tilt = (e) => { if (e.gamma != null) set(clamp(.5 + e.gamma / 60), clamp(.5 + (e.beta - 45) / 60)); };
    const ask = () => { DeviceOrientationEvent?.requestPermission?.().catch(() => {}); };
    el.addEventListener("pointermove", move);
    addEventListener("deviceorientation", tilt);
    addEventListener("pointerdown", ask, { once: true });
    return () => { el.removeEventListener("pointermove", move); removeEventListener("deviceorientation", tilt); removeEventListener("pointerdown", ask); };
  }, []);
  useOverlay(true, () => (more ? setMore(false) : onClose())); // Esc, Back button, scroll lock
  return (
    <div className="ss" role="dialog" aria-modal="true" aria-label="Share your ZeroBots card">
      <button type="button" className="ss-x" aria-label="Close" onClick={onClose}>✕</button>
      <div className="ss-body">
        <div ref={card} className={`ss-card${loaded ? " on" : ""}`}><img src={story} alt="Your ZeroBots card" width="1080" height="1350" onLoad={() => setLoaded(true)} /><i className="ss-holo" aria-hidden="true" /></div>
        <h2>{s.title || "Share your ZeroBots card"}</h2>
        <p className="mute">{s.sub || "One Agent ID. One player."}</p>
        <div className="ss-row">
          <button type="button" onClick={copy}><span><Ico k="link" /></span>Copy link</button>
          <a href={xUrl} target="_blank" rel="noreferrer"><span><Brand k="x" /></span>Share on X</a>
          <button type="button" onClick={() => save()}><span><Ico k="save" /></span>Save image</button>
          <button type="button" onClick={() => setMore(true)}><span><Ico k="more" /></span>More</button>
        </div>
        <div className="ss-cta">
          <button type="button" className="btn" onClick={onPlay}>Play today&apos;s quests</button>
          <button type="button" className="btn ghost" onClick={onPass}>View my Pass</button>
        </div>
      </div>
      {more && <>
        <div className="ss-scrim" onClick={() => setMore(false)} />
        <div className="ss-sheet" role="dialog" aria-label="More ways to share">
          <span className="ss-grab" />
          <img className="ss-wide" src={wide} alt="Wide version of your card" width="1200" height="630" />
          <div className="ss-row sm">
            <button type="button" onClick={native}><span><Ico k="share" /></span>Share…</button>
            <button type="button" onClick={() => save()}><span><Ico k="save" /></span>Save</button>
            <button type="button" onClick={() => save(wide, "zerobots-card-wide.png")}><span><Ico k="wide" /></span>Wide</button>
            <button type="button" onClick={copy}><span><Ico k="link" /></span>Copy link</button>
            <a href={xUrl} target="_blank" rel="noreferrer"><span><Brand k="x" /></span>X</a>
            <a href={tgUrl} target="_blank" rel="noreferrer"><span><Brand k="tg" /></span>Telegram</a>
          </div>
          <p className="dim xs">Instagram, WhatsApp and other apps: tap Share… on your phone.</p>
        </div>
      </>}
      {view && <div className="ss-view" role="dialog" aria-label="Save your card" onClick={() => setView(null)}>
        <img src={view} alt="Your ZeroBots card" />
        <p>Press and hold the image, then tap Save to Photos.</p>
        <button type="button" className="btn sm ghost">Done</button>
      </div>}
      {note && <div className="ss-note" role="status">{note}</div>}
    </div>
  );
}
