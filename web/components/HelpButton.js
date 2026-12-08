"use client";
// Phone header: opens the ZeroBots Helper (the floating robot is hidden on phones so it never covers content).
export default function HelpButton() {
  return (
    <button type="button" className="hhelp" aria-label="ZeroBots Helper" title="ZeroBots Helper" onClick={() => dispatchEvent(new Event("zb:helper"))}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6" /><path d="M12 17.2h.01" /></svg>
    </button>
  );
}
