import "../brand.css";
import { manifest } from "../lib";

export const metadata = { title: "ZeroBots — Private", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// The only open page of the private hub (when BRAND_PASSWORD is set). No site header: nothing links here.
export default async function Login({ searchParams }) {
  const e = (await searchParams)?.e, lib = !!(await manifest());
  return (
    <main className="bl">
      <form className="bl-card" data-lib={lib ? "1" : "0"} method="post" action="/brand/api/login">
        <img src="/logo.svg" alt="ZeroBots" height="26.7" className="bl-logo lg-d" /><img src="/logo-light.svg" alt="" height="26.7" className="bl-logo lg-l" />
        <h1>Private</h1>
        <label htmlFor="bl-p">Password</label>
        <input id="bl-p" name="password" type="password" autoComplete="current-password" required autoFocus maxLength={200} />
        {e && <p className="bl-err" role="alert">{e === "wait" ? "Too many tries. Wait 15 minutes." : "That did not work."}</p>}
        <button type="submit">Open</button>
      </form>
    </main>
  );
}
