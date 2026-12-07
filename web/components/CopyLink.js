"use client";
import { useState } from "react";
import { copy } from "../lib/copy";
export default function CopyLink({ url, className = "btn ghost" }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className={className} onClick={() => copy(url).then((y) => { if (y) { setOk(true); setTimeout(() => setOk(false), 2000); } })}>{ok ? "Copied ✓" : "Copy link"}</button>;
}
