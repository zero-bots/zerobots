"use client";
import { useState } from "react";
// Password field with a show/hide eye. 16px text (no iOS zoom), one field named "password" for password managers.
export default function PwField() {
  const [show, setShow] = useState(false);
  return (
    <div className="bl-pw">
      <input id="bl-p" name="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="off" autoCorrect="off" spellCheck={false} required autoFocus maxLength={200} />
      <button type="button" className="bl-eye" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{show && <path d="M4 4l16 16" />}</svg>
      </button>
    </div>);
}
