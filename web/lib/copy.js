// Copy that works on Brave/Chrome Android, iOS and http: Clipboard API first, then a hidden textarea + execCommand.
// -> true when copied. Buzzes the phone a little on success.
export async function copy(text) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {}
  if (!ok) {
    const t = document.createElement("textarea");
    t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; // 16px: no iOS zoom
    document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
    try { ok = document.execCommand("copy"); } catch {}
    t.remove();
  }
  if (ok) navigator.vibrate?.(20);
  return ok;
}

// Selects the text of an element so the user can long-press → Copy (when copying is blocked).
export function selectText(el) {
  if (!el) return;
  const r = document.createRange(); r.selectNodeContents(el);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  el.scrollIntoView({ block: "nearest" });
}
