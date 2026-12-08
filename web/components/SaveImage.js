"use client";
import { useEffect, useRef, useState } from "react";
import "./shareScreen.css";

// "Save image" without leaving the page: the PNG is fetched in advance so the tap can open the phone's share sheet
// ("Save Image" goes to Photos). No file share: a blob download (desktop, Android) or a long-press viewer (iOS).
export default function SaveImage({ src, name = "zerobots-card.png", className = "btn ghost", children = "Save image" }) {
  const blob = useRef(null);
  const [view, setView] = useState(null);
  useEffect(() => { blob.current = fetch(src).then((r) => r.blob()); blob.current.catch(() => {}); }, [src]);
  const save = async () => {
    try {
      const f = new File([await (blob.current || fetch(src).then((r) => r.blob()))], name, { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; }
      if (/iP(hone|ad|od)/.test(navigator.userAgent)) { setView(URL.createObjectURL(f)); return; }
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: name });
      document.body.append(a); a.click(); a.remove();
    } catch (e) { if (e?.name !== "AbortError") setView(src); }
  };
  return (<>
    <button type="button" className={className} onClick={save}>{children}</button>
    {view && <div className="ss-view" style={{ zIndex: 60 }} role="dialog" aria-label="Save your card" onClick={() => setView(null)}>
      <img src={view} alt="Your ZeroBots card" />
      <p>Press and hold the image, then tap Save to Photos.</p>
      <button type="button" className="btn sm ghost">Done</button>
    </div>}
  </>);
}
