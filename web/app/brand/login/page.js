import "../brand.css";
import { manifest } from "../lib";
import PwField from "./PwField";

export const metadata = { title: "Brand studio · ZeroBots", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const ERR = { 1: "Wrong password. Check it and try again.", wait: "Too many wrong tries. Wait 15 minutes, then try again.", form: "That did not go through. Try again." };

// The only open page of the private studio (when BRAND_PASSWORD is set). Full screen, card centred, no page scroll.
export default async function Login({ searchParams }) {
  const e = (await searchParams)?.e, lib = !!(await manifest());
  return (
    <main className="bl">
      <form className="bl-card" data-lib={lib ? "1" : "0"} method="post" action="/brand/api/login">
        <a href="/" className="bl-home" aria-label="ZeroBots home"><img src="/logo/zerobots-logo_dark.svg" alt="ZeroBots" width="162" height="32" className="bl-logo lg-d" /><img src="/logo/zerobots-logo_light.svg" alt="" width="162" height="32" className="bl-logo lg-l" /></a>
        <h1>Brand studio</h1>
        <p className="bl-sub">Owner sign-in. Private area for ZeroBots brand files.</p>
        <label htmlFor="bl-p">Password</label>
        <PwField />
        {e && <p className="bl-err" role="alert">{ERR[e] || ERR.form}</p>}
        <button type="submit" className="bl-go">Open</button>
        <a href="/brand" className="bl-back">← Back to the public brand kit</a>
      </form>
      <p className="bl-foot">zerobots.network</p>
    </main>
  );
}
