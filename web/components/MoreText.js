"use client";
import { useEffect, useRef, useState } from "react";

// Clamped paragraph (lines set in CSS) with a More / Less button that shows only when the text is cut.
export default function MoreText({ className, children }) {
  const ref = useRef(null);
  const [cut, setCut] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const check = () => { if (!el.classList.contains("open")) setCut(el.scrollHeight > el.clientHeight + 1); };
    check();
    const ro = new ResizeObserver(check); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (<>
    <p ref={ref} className={`${className}${open ? " open" : ""}`} data-no-i18n>{children}</p>
    {(cut || open) && <button type="button" className="more-t" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Less" : "More"}</button>}
  </>);
}
