// Public campaign page: /c/{id} shows the campaign's branding, its tasks and "Proof of real users", live from BNB Chain.
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import CopyLink from "../../../components/CopyLink";
import CampaignCover from "../../../components/CampaignCover";
import { SITE, configured, chain, TASK_TYPES, client, ADDR, scoreAbi } from "../../../lib/chain";
import { boostOf } from "../../../lib/rank";
import { rankRows, funnel } from "../../../lib/campaignRank";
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
  if (!c) return { title: "Campaign · ZeroBots", description: "A ZeroBots campaign: quests only real Binance Agent ID holders can finish, verified on BNB Chain." };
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
  const top = rankRows(c).slice(0, 10);
  const boost = await Promise.all(top.map((x) => client.readContract({ address: ADDR.score, abi: scoreAbi, functionName: "scoreOf", args: [x.address] }).then((n) => boostOf(Number(n))).catch(() => 1)));
  const fun = funnel(c), fmax = Math.max(1, fun[0].n), r = c.rules;
  // "Duplicate": opens /create with this campaign's branding and tasks filled in (same #d= format as a preview link)
  const dup = `/create#d=${encodeURIComponent(JSON.stringify({
    p: { project: b.project, name: `${c.name} (copy)`.slice(0, 48), description: b.description, website: b.website || "", x: b.x || "", logo: b.logo?.startsWith("https://") ? b.logo : "", cover: b.cover || "", accent: b.accent, level: r.level, minScore: String(r.minScore || 40), reward: r.reward },
    tasks: c.tasks.map((t) => ({ type: TASK_TYPES.indexOf(t.type), target: /^0x0+$/.test(t.target) ? "" : t.target, amount: t.amount, points: String(t.points), label: t.label })),
  }))}`;
  const embed = `<script src="${SITE}/embed.js" data-campaign="${c.id}"></script>`;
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
            <a className="btn ghost sm" href={`/api/campaign/${c.id}/csv?format=airdrop`} download>Airdrop CSV</a>
            <a className="btn ghost sm" href={`/api/campaign/${c.id}/certificate`} target="_blank" rel="noreferrer">Bot-free certificate (image)</a>
            <CopyLink url={url} className="btn ghost sm" />
          </div>
        </section>

        <section className="cp-rules" aria-label="Who can join">
          <div><span className="dim xs">Who can join · anti-bot level <span data-no-i18n>{r.level}</span>/3</span><b>{r.level >= 2 ? <>Agent ID + HumanScore <span data-no-i18n>{r.minScore}</span>+</> : "Binance Agent ID holders"}{r.level === 3 ? " + check-in streak" : ""}</b>
            {r.level >= 2 && <span className="dim xs">The HumanScore floor is applied in the CSV export, not by the contract.</span>}</div>
          {r.cap > 0 && <div><span className="dim xs">Badges claimed</span><b><span data-no-i18n>{Math.min(c.proof.badges, r.cap)}/{r.cap}</span></b>{c.proof.badges >= r.cap && <span className="xs">Season full</span>}
            <span className="cp-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (c.proof.badges / r.cap) * 100)}%` }} /></span>
            <span className="dim xs">Only the first finishers count for this season. Badge only, no prize.</span></div>}
          {r.reward && <div><span className="dim xs">Reward from <span data-no-i18n>{b.project}</span>, sent by them</span><b data-no-i18n>{r.reward}</b><span className="dim xs">ZeroBots holds no prizes.</span></div>}
        </section>

        <section className="cp-an" aria-labelledby="an">
          <h2 id="an" className="cp-h2">Campaign analytics</h2>
          <div className="cp-an2">
            <div className="cp-fun"><span className="dim xs">From could join to finished · on-chain</span>
              {fun.map((x) => <div key={x.k} className="cp-fr"><span>{x.k}</span><span className="cp-bar" aria-hidden="true"><span style={{ width: `${(x.n / fmax) * 100}%` }} /></span><b data-no-i18n>{x.n}</b></div>)}
            </div>
            <div className="cp-lb"><span className="dim xs">Leaderboard · points in this campaign</span>
              {top.length ? <ol>{top.map((x, i) => <li key={x.address}><i data-no-i18n>{x.rank}</i><a className="mono" href={`/u/${x.address}`} data-no-i18n>{short(x.address)}</a><b data-no-i18n>{x.points}{boost[i] > 1 && <small className="cp-boost" title="Human boost from HumanScore (display only)"> ×{boost[i]}</small>}</b></li>)}</ol>
                : <p className="dim s">No players yet. Share the link to get the first ones.</p>}
              {boost.some((b) => b > 1) && <p className="dim xs">×1.25 to ×2: Human boost from HumanScore tier. Display only: the contract and the CSV count plain points.</p>}
            </div>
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

        <section className="cp-tools" aria-label="For the project">
          <details className="fold"><summary>Embed this campaign on your site</summary>
            <p className="dim xs">Paste this where the card should appear. It shows live players and a Start button.</p>
            <pre className="cp-pre" data-no-i18n>{embed}</pre><CopyLink url={embed} className="btn ghost sm" />
          </details>
          <details className="fold"><summary>Pick winners (re-checkable draw)</summary>
            <p className="dim xs">Choose a BSC block number that is not mined yet and announce it. When it is mined, its hash picks the winners from the wallets that finished every task. Anyone can re-run it. ZeroBots holds no prizes: you send any reward yourself.</p>
            <form className="cp-draw" action={`/api/campaign/${c.id}/draw`} method="get" target="_blank">
              <label>Block<input className="inp" name="block" type="number" min="1" required inputMode="numeric" /></label>
              <label>Winners<input className="inp" name="k" type="number" min="1" max="1000" defaultValue="3" required inputMode="numeric" /></label>
              <button type="submit" className="btn ghost sm">Show result</button>
            </form>
          </details>
          <Link className="btn ghost sm" href={dup}>Duplicate as a new campaign</Link>
        </section>

        <p className="dim xs cp-foot">
          Created by <a href={`${SCAN}/address/${c.creator}`} target="_blank" rel="noopener noreferrer" data-no-i18n>{short(c.creator)}</a> · {c.start > 0 && <><span data-no-i18n>{dt(c.start)}{c.end ? ` → ${dt(c.end)}` : ""}</span> · </>}{c.end ? null : <>No end date · </>}<Link href="/create">Run your own campaign →</Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
