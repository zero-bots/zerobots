"use client";
import { useState } from "react";
export default function CopyLink({ url, className = "btn ghost" }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className={className} onClick={() => navigator.clipboard?.writeText(url).then(() => { setOk(true); setTimeout(() => setOk(false), 2000); })}>{ok ? "Copied ✓" : "Copy link"}</button>;
}
