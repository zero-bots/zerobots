// Public campaign page: /c/{id} shows the campaign's branding, its tasks and "Proof of real users", live from BNB Chain.
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import CopyLink from "../../../components/CopyLink";
import CampaignCover from "../../../components/CampaignCover";
import { SITE, configured, chain } from "../../../lib/chain";
import { getCampaign } from "../../../lib/campaign";

export const revalidate = 300;

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const SCAN = chain.blockExplorers?.default?.url || "https://bscscan.com";
const WHAT = {
  CHECKIN_STREAK: (t) => (Number(t.amount) > 1 ? `Check in ${t.amount} days in a row` : "Check in on-chain once"),
  HOLD_PASS: () => "Hold a ZeroBots Human Pass",
  HOLD_EXTERNAL_NFT: (t) => `Hold an NFT from ${short(t.target)}`,
  HOLD_TOKEN: (t) => `Hold a token from ${short(t.target)}`,
  CONTRACT_CALL: (t) => `A real transaction to ${short(t.target)}`,
};
const load = async (id) => (configured() && /^\d+$/.test(id) ? getCampaign(Number(id)).catch(() => null) : null);

export async function generateMetadata({ params }) {
  const { id } = await params;
  const c = await load(id);
  if (!c) return { title: "Campaign · ZeroBots" };
  const title = `${c.name} · ZeroBots campaign`;
  const description = `${c.proof.players} real Agent ID players so far. Only Binance Agent ID holders can complete these tasks on BNB Chain.`;
  return { title, description, alternates: { canonical: `${SITE}/c/${c.id}` }, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

function Logo({ b, size = 64 }) {
  const mono = b.project.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "ZB";
  return b.logo
    ? <span className="cp-logo" style={{ width: size, height: size }}><img src={b.logo} alt={b.project} width={size} height={size} /></span>
    : <span className="cp-logo mono" style={{ width: size, height: size, "--c": b.accent }}><b data-no-i18n>{mono}</b></span>;
}

export default async function CampaignPage({ params }) {
  const { id } = await params;
  const c = await load(id);
  if (!c) notFound();
  const b = c.brand, url = `${SITE}/c/${c.id}`;
  const max = Math.max(1, ...c.tasks.map((t) => t.completions));
  const dt = (s) => new Date(s * 1000).toISOString().slice(0, 10);
  return (
    <>
      <Header solid />
      <main className="wrap cp">
        <CampaignCover name={c.name} project={b.project} cover={b.cover} logo={b.logo} accent={b.accent} own={b.own} />
        <div className="cp-head">
          <Logo b={b} />
          <div className="cp-title">
            <span className={`cp-st ${c.status}`}>{c.status === "live" ? "Live" : c.status === "soon" ? "Starts soon" : "Ended"}</span>
            <h1 data-no-i18n>{c.name}</h1>
            <p className="mute"><span data-no-i18n>{b.project}</span>{b.description ? <> · <span data-no-i18n>{b.description}</span></> : null}</p>
          </div>
          <div className="cp-cta">
            {c.status !== "ended" && <Link className="btn" href={`/app?quest=${c.id}`}>Start quest</Link>}
            {b.website && <a className="btn ghost sm" href={b.website} target="_blank" rel="noopener noreferrer">Website ↗</a>}
          </div>
        </div>

        <section className="cp-proof" aria-labelledby="proof">
          <div className="cp-ph"><h2 id="proof">Proof of real users</h2><span className="dim xs">Live from BNB Chain mainnet · updates every 5 min</span></div>
          <div className="cp-stats">
            <div><b data-no-i18n>{c.proof.players}</b><span>Unique Agent ID players</span></div>
            <div><b data-no-i18n>{c.tasks.reduce((n, t) => n + t.completions, 0)}</b><span>Task completions</span></div>
            <div><b data-no-i18n>{c.proof.badges}</b><span>Badges claimed</span></div>
            <div className="bad"><b data-no-i18n>{c.proof.blocked}</b><span>Attempts blocked here</span></div>
          </div>
          <p className="dim xs">Every player holds a Human Pass, which needs a Binance Agent ID: one Agent ID, one player. Across ZeroBots, <b data-no-i18n>{c.proof.passBlocked}</b> wallets without an Agent ID were turned away.</p>
          <div className="cp-dl">
            <a className="btn sm" href={`/api/campaign/${c.id}/csv`} download>Download CSV of players</a>
            <CopyLink url={url} className="btn ghost sm" />
          </div>
        </section>

        <section aria-labelledby="tasks">
          <h2 id="tasks" className="cp-h2">Tasks</h2>
          <ol className="cp-tasks">{c.tasks.map((t) => (
            <li key={t.id} className="cp-task">
              <i data-no-i18n>{t.id + 1}</i>
              <div className="cp-tb">
                <b data-no-i18n>{t.label}</b>
                <span className="dim xs">{WHAT[t.type]?.(t) || t.type}{t.type !== "HOLD_PASS" && t.type !== "CHECKIN_STREAK" ? <> · <a href={`${SCAN}/address/${t.target}`} target="_blank" rel="noopener noreferrer">BscScan ↗</a></> : null}</span>
                <span className="cp-bar" aria-hidden="true"><span style={{ width: `${(t.completions / max) * 100}%` }} /></span>
              </div>
              <div className="cp-tn"><b data-no-i18n>{t.completions}</b><span className="dim xs">done</span><span className="cp-pts"><span data-no-i18n>+{t.points}</span> pts</span></div>
            </li>))}
          </ol>
          {c.bonus.length > 0 && <div className="cp-bonus">
            <span className="dim xs">Bonus from {c.brand.project} · not verified on-chain · 0 points toward HumanScore</span>
            <div>{c.bonus.map((b) => <a key={b.url} className="pill" href={b.url} target="_blank" rel="noopener noreferrer nofollow" data-no-i18n>{b.label} ↗</a>)}</div>
          </div>}
        </section>

        <p className="dim xs cp-foot">
          Created by <a href={`${SCAN}/address/${c.creator}`} target="_blank" rel="noopener noreferrer" data-no-i18n>{short(c.creator)}</a> · {c.start > 0 && <><span data-no-i18n>{dt(c.start)}{c.end ? ` → ${dt(c.end)}` : ""}</span> · </>}{c.end ? null : <>No end date · </>}<Link href="/create">Run your own campaign →</Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
