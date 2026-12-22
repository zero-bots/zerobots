// Public campaign page: /c/{id}. Player-first: hero, then tabs (Play · Leaderboard · Proof of real users · For the project)
// with the player's own task states and the badge card (components/CampaignBody.js). Everything is read live from BNB Chain.
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import CopyLink from "../../../components/CopyLink";
import CampaignCover from "../../../components/CampaignCover";
import MoreText from "../../../components/MoreText";
import CampaignBody, { SIc } from "../../../components/CampaignBody";
import Effort from "../../../components/Effort";
import { SITE, configured, chain, TASK_TYPES, client, ADDR, scoreAbi } from "../../../lib/chain";
import { boostOf } from "../../../lib/rank";
import { rankRows, funnel } from "../../../lib/campaignRank";
import { getCampaign } from "../../../lib/campaign";

export const revalidate = 300;
// Build no pages ahead; each campaign page is cached on first visit and refreshed every `revalidate` seconds (ISR).
export async function generateStaticParams() { return []; }

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const SCAN = chain.blockExplorers?.default?.url || "https://bscscan.com";
const WHAT = {
  CHECKIN_STREAK: (t) => (Number(t.amount) > 1 ? `Check in on ZeroBots ${t.amount} days in a row` : "Check in on ZeroBots once"),
  HOLD_PASS: () => "Hold a ZeroBots Human Pass (needs a Binance Agent ID)",
  HOLD_EXTERNAL_NFT: (t) => `Hold an NFT from ${short(t.target)}`,
  HOLD_TOKEN: (t) => `Hold a token from ${short(t.target)}`,
  CONTRACT_CALL: (t) => `A real transaction to ${short(t.target)}`,
};
// null = no such campaign (404). A failed chain read throws, so ISR keeps the last good page instead of caching a 404.
const load = async (id) => (configured() && /^\d+$/.test(id) ? getCampaign(Number(id)) : null);

// Tab titles stay under ~30 characters: long names are cut at a word boundary.
const fit = (s, n) => s.length <= n ? s : (s.slice(0, n + 1).replace(/\s+\S*$/, "") || s.slice(0, n)) + "…";
export async function generateMetadata({ params }) {
  const { id } = await params;
  const c = await load(id);
  if (!c) return { title: "Campaign · ZeroBots", description: "A ZeroBots campaign: quests only real Binance Agent ID holders can finish, verified on BNB Chain." };
  const title = `${fit(c.name, 22)} · ZeroBots`;
  const description = `${c.proof.players} real Agent ID players so far. Only Binance Agent ID holders can complete these tasks on BNB Chain.`;
  return { title, description, alternates: { canonical: `${SITE}/c/${c.id}` }, openGraph: { title, description, images: [{ url: "https://zerobots.network/og-home-v2.png", width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", title, description, images: ["https://zerobots.network/og-home-v2.png"] } };
}

function Logo({ b, size = 72 }) {
  const mono = b.project.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "ZB";
  return b.logo
    ? <span className="cp-logo" style={{ width: size, height: size }}><img src={b.logo} alt={b.project} width={size} height={size} /></span>
    : <span className="cp-logo mono" style={{ width: size, height: size, "--c": b.accent }}><b data-no-i18n>{mono}</b></span>;
}
const GLOBE = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z" /></svg>;

export default async function CampaignPage({ params }) {
  const { id } = await params;
  const c = await load(id);
  if (!c) notFound();
  const b = c.brand, url = `${SITE}/c/${c.id}`, r = c.rules;
  const dt = (s) => new Date(s * 1000).toISOString().slice(0, 10);
  const top = rankRows(c).slice(0, 10);
  const boost = await Promise.all(top.map((x) => client.readContract({ address: ADDR.score, abi: scoreAbi, functionName: "scoreOf", args: [x.address] }).then((n) => boostOf(Number(n))).catch(() => 1)));
  const fun = funnel(c), fmax = Math.max(1, fun[0].n);
  const days = c.end ? Math.ceil((c.end - Date.now() / 1000) / 86400) : 0;
  const when = c.status === "soon" ? `starts ${dt(c.start)}` : c.status === "ended" ? `ended ${dt(c.end)}` : c.end ? (days <= 1 ? "ends today" : `ends in ${days} days`) : "no end date";
  const ended = c.status === "ended";
  const socials = [[!ended && b.website, "Website", null], [b.x, "X", "x"], [b.telegram, "Telegram", "tg"], [b.discord, "Discord", "discord"], [b.other, "Link", "link"]].filter(([u]) => u);
  // "Duplicate": opens /create with this campaign's branding and tasks filled in (same #d= format as a preview link)
  const dup = `/create#d=${encodeURIComponent(JSON.stringify({
    p: { project: b.project, name: `${c.name} (copy)`.slice(0, 48), description: b.description, website: b.website || "", x: b.x || "", telegram: b.telegram || "", discord: b.discord || "", other: b.other || "",
      logo: b.logo?.startsWith("https://") ? b.logo : "", cover: b.cover || "", accent: b.accent, level: r.level, rewardKind: r.rewardKind, reward: r.reward },
    tasks: c.tasks.map((t) => ({ type: TASK_TYPES.indexOf(t.type), target: /^0x0+$/.test(t.target) ? "" : t.target, amount: t.amount, points: String(t.points), label: t.label })),
    bonus: c.bonus,
  }))}`;
  const embed = `<script src="${SITE}/embed.js" data-campaign="${c.id}"></script>`;
  const rules = `Who can join: ${r.level >= 2 ? `Agent ID + HumanScore ${r.minScore}+` : "Binance Agent ID holders"}${r.level === 3 ? " + check-in streak" : ""} · anti-bot level ${r.level}/3${r.reward ? ` · Reward from ${b.project}: ${r.reward} (sent by them, ZeroBots holds no prizes)` : ""}`;

  const board = (
    <div className="cc cp-lb">
      <p className="dim xs">Points in this campaign, live from BNB Chain</p>
      {top.length ? <ol>{top.map((x, i) => <li key={x.address}><i data-no-i18n>{x.rank}</i><a className="mono" href={`/u/${x.address}`} data-no-i18n>{short(x.address)}</a><b data-no-i18n>{x.points}{boost[i] > 1 && <small className="cp-boost" title="Human boost from HumanScore (display only)"> ×{boost[i]}</small>}</b></li>)}</ol>
        : <p className="dim s">No players yet. Share the link to get the first ones.</p>}
      {boost.some((x) => x > 1) && <p className="dim xs">×1.25 to ×2: Human boost from HumanScore tier. Display only: the contract and the CSV count plain points.</p>}
    </div>);
  const proof = (
    <div className="cc cp-proof">
      <p className="dim xs">Live from BNB Chain mainnet · updates every 5 min</p>
      <div className="cp-stats">
        <div><b data-no-i18n>{c.proof.players}</b><span>Unique Agent ID players</span></div>
        <div><b data-no-i18n>{c.tasks.reduce((n, t) => n + t.completions, 0)}</b><span>Task completions</span></div>
        <div><b data-no-i18n>{c.proof.badges}</b><span>Badges claimed</span></div>
        <div className="bad"><b data-no-i18n>{c.proof.blocked}</b><span>Attempts blocked here</span></div>
      </div>
      <p className="dim xs">Every player holds a Human Pass, which needs a Binance Agent ID: one Agent ID, one player. Across ZeroBots, <b data-no-i18n>{c.proof.passBlocked}</b> wallets without an Agent ID were turned away.</p>
    </div>);
  const tools = (
    <div className="cc cp-tools2">
      <div className="cp-dl">
        <a className="btn sm" href={`/api/campaign/${c.id}/csv`} download>Download CSV of players</a>
        <a className="btn ghost sm" href={`/api/campaign/${c.id}/csv?format=airdrop`} download>Airdrop CSV</a>
        <a className="btn ghost sm" href={`/api/campaign/${c.id}/certificate`} target="_blank" rel="noreferrer">Bot-free certificate (image)</a>
        <CopyLink url={url} className="btn ghost sm" />
      </div>
      <h3 className="cp-h3">Analytics</h3>
      <div className="cp-fun"><span className="dim xs">From could join to finished · on-chain</span>
        {fun.map((x) => <div key={x.k} className="cp-fr"><span>{x.k}</span><span className="cp-bar" aria-hidden="true"><span style={{ width: `${(x.n / fmax) * 100}%` }} /></span><b data-no-i18n>{x.n}</b></div>)}
      </div>
      <details className="fold"><summary>Pick winners (re-checkable draw)</summary>
        <p className="dim xs">Before the campaign ends, choose a BSC block number that will be mined after the end and announce it. When it is mined, its hash picks the winners from the wallets that finished every task. Blocks mined before the end are refused. Anyone can re-run it. ZeroBots holds no prizes: you send any reward yourself.</p>
        <form className="cp-draw" action={`/api/campaign/${c.id}/draw`} method="get" target="_blank">
          <label>Block<input className="inp" name="block" type="number" min="1" required inputMode="numeric" /></label>
          <label>Winners<input className="inp" name="k" type="number" min="1" max="1000" defaultValue="3" required inputMode="numeric" /></label>
          <button type="submit" className="btn ghost sm">Show result</button>
        </form>
      </details>
      <details className="fold"><summary>Embed this campaign on your site</summary>
        <p className="dim xs">Paste this where the card should appear. It shows live players and a Start button.</p>
        <pre className="cp-pre" data-no-i18n>{embed}</pre><CopyLink url={embed} className="btn ghost sm" />
      </details>
      <Link className="btn ghost sm" href={dup}>Duplicate as a new campaign</Link>
      <p className="dim xs">Task contracts: {c.tasks.filter((t) => !/^0x0+$/.test(t.target)).map((t) => <a key={t.id} className="l" href={`${SCAN}/address/${t.target}`} target="_blank" rel="noopener noreferrer" data-no-i18n>{short(t.target)} ↗ </a>)}</p>
    </div>);

  return (
    <>
      <Header solid />
      <main className="wrap cp cp2">
        <CampaignCover name={c.name} project={b.project} cover={b.cover} logo={b.logo} accent={b.accent} own={b.own} bare />
        <div className="cp-head">
          <Logo b={b} />
          <div className="cp-title">
            <span className="dim xs cp-proj" data-no-i18n>{b.project}</span>
            <h1 data-no-i18n>{c.name}</h1>
            <p className="cp-meta"><span className={`cp-st ${c.status}`}>{c.status === "live" ? "Live" : c.status === "soon" ? "Starts soon" : "Ended"}</span>
              <span>{when}</span><Effort tasks={c.tasks} /><span><span data-no-i18n>{c.proof.players}</span> {c.proof.players === 1 ? "real player" : "real players"}</span></p>
            {b.description && <MoreText className="mute cp-desc">{b.description}</MoreText>}
          </div>
          {socials.length > 0 && <div className="cp-soc">{socials.map(([u, l, k]) => <a key={l} href={u} target="_blank" rel="noopener noreferrer nofollow" aria-label={l} title={l}>{k ? <SIc k={k} s={16} /> : GLOBE}</a>)}</div>}
        </div>

        <CampaignBody
          c={{ id: c.id, tasks: c.tasks.map((t) => ({ id: t.id, label: t.label, points: t.points, type: t.type, needsProof: t.type === "CONTRACT_CALL", what: WHAT[t.type]?.(t) || t.type })),
            ended, bonus: ended ? [] : c.bonus, cap: r.cap, badges: c.proof.badges, players: c.proof.players, blocked: c.proof.blocked, rules }}
          project={{ name: b.project, website: b.website, tools }} board={board} proof={proof}
          share={!ended && <><CopyLink url={url} className="btn ghost" /><a className="btn ghost" href={`https://x.com/intent/post?text=${encodeURIComponent(`${c.name}: a quest only real humans can finish.`)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Post on X ↗</a></>} />

        <p className="cc cp-foot">
          Created by <a href={`${SCAN}/address/${c.creator}`} target="_blank" rel="noopener noreferrer" data-no-i18n>{short(c.creator)}</a> · {c.start > 0 && <><span data-no-i18n>{dt(c.start)}{c.end ? ` → ${dt(c.end)}` : ""}</span> · </>}<Link href="/create">Run your own campaign →</Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
