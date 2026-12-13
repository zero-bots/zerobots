"use client";
import { useEffect, useRef, useState } from "react";

// Brand hub behaviour by event delegation: [data-zoom] opens the full image, [data-copy] copies text,
// [data-png] saves a webp-stored image as PNG (same pixels, drawn on a canvas).
export default function BrandUI() {
  const dlg = useRef(null), [src, setSrc] = useState(""), [toast, setToast] = useState("");
  useEffect(() => {
    const say = (t) => { setToast(t); setTimeout(() => setToast(""), 1600); };
    const on = async (e) => {
      const z = e.target.closest("[data-zoom]"), c = e.target.closest("[data-copy]"), p = e.target.closest("[data-png]");
      if (z) { setSrc(z.dataset.zoom); dlg.current?.showModal(); }
      else if (c) { try { await navigator.clipboard.writeText(c.dataset.copy); say("Copied"); } catch { say("Copy failed"); } }
      else if (p) {
        p.disabled = true;
        try {
          const img = new Image(); img.src = p.dataset.png; await img.decode();
          const cv = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight });
          cv.getContext("2d").drawImage(img, 0, 0);
          const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
          const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: p.dataset.name });
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } catch { say("Could not make the PNG"); }
        p.disabled = false;
      }
    };
    document.addEventListener("click", on);
    return () => document.removeEventListener("click", on);
  }, []);
  return (
    <>
      <dialog ref={dlg} className="bh-zoom" onClick={(e) => e.target === dlg.current && dlg.current.close()} onClose={() => setSrc("")}>
        <form method="dialog"><button className="bh-x" aria-label="Close">✕</button></form>
        {src && <img src={src} alt="" />}
      </dialog>
      <div className="bh-toast" role="status" aria-live="polite">{toast}</div>
    </>
  );
}
