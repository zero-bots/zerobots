// Collectible profile card (Pass tab and /u/0x…): every number comes from BNB Chain; the frame gets rarer as HumanScore grows.
import Logo from "./Logo";
import { rankOf, levelOf, TIER, short } from "../lib/rank";
import R1Avatar from "./R1Avatar";
import Term from "./Term";
import "./profileCard.css";

// R1 robot face made from the wallet address (owner pick 2026-12-16); live = the signed-in user's own card, cycling expressions.
export function Avatar({ address, size = 64, live = false }) {
  return <span className="pc-av" role="img" aria-label="Robot face made from this wallet address"><R1Avatar address={address} size={size} live={live} /></span>;
}

function Ring({ value, size = 84 }) {
  const s = 7, r = size / 2 - s, c = 2 * Math.PI * r;
  return (
    <svg className="pc-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`HumanScore ${value} out of 100`} role="img">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth={s} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--pa)" strokeWidth={s} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dy=".35em" textAnchor="middle" style={{ fill: "var(--ink)", font: "700 26px 'Space Grotesk',sans-serif" }}>{value}</text>
    </svg>
  );
}

// p: { address, name, hasAgentId, score, points, streak, longest, days, passId, hasPass, badgeCount }; badges: rendered icons
export default function ProfileCard({ p, badges = null, live = false }) {
  const rank = rankOf({ score: p.score, hasPass: p.hasPass, longest: p.longest, badges: p.badgeCount });
  const t = TIER[rank.tier], lv = levelOf(p.points);
  return (
    <div className={`pcard t-${rank.tier}`} style={{ "--pa": t.a, "--pb": t.b }}>
      <span className="pc-shine" aria-hidden="true" />
      <div className="pc-top"><Logo height={14} className="pc-brand" /><span className="pc-tier">{t.label} · Lv {lv}</span></div>
      <div className="pc-id">
        <Avatar address={p.address} live={live} />
        <div className="pc-who">
          <b className="pc-name">{p.name || short(p.address)}{p.hasAgentId && <span className="pc-ok" title="Holds a Binance Agent ID">✓</span>}</b>
          <span className="pc-rank">{rank.title}</span>
          <span className="pc-addr">{short(p.address)}</span>
        </div>
        <Ring value={p.score} />
      </div>
      <div className="pc-stats">
        <div><b>{p.points}</b><span>Points</span></div>
        <div><b>{p.streak > 0 ? <span className="pc-fl" aria-hidden="true">🔥</span> : null}{p.streak}</b><span>Streak</span></div>
        <div><b>{p.longest}</b><span>Best streak</span></div>
        <div><b>{p.days}</b><span>Days active</span></div>
      </div>
      <div className="pc-badges">{p.badgeCount ? badges : <span className="pc-none">No badges yet: finish a quest to earn one</span>}</div>
      <div className="pc-foot"><span>{p.hasPass ? `Human #${p.passId}` : "No Human Pass yet"}</span><span>Soulbound · BNB Chain</span></div>
    </div>
  );
}

// The same card, one row high, for the app's Home: score, tier, points, streak. Opens the Pass tab.
export function PassStrip({ p, onOpen }) {
  const rank = rankOf({ score: p.score, hasPass: p.hasPass, longest: p.longest, badges: p.badgeCount }), t = TIER[rank.tier];
  return (
    <div className={`pcard pcmini in t-${rank.tier}`} style={{ "--pa": t.a, "--pb": t.b }}>
      <span className="pc-shine" aria-hidden="true" />
      <Ring value={p.score} />
      <div className="pcm-b">
        <div className="pcm-h"><span className="pcm-l">HumanScore<Term k="score" icon /></span><span className="pc-tier">{t.label}</span></div>
        <b className="pcm-r">{rank.title}</b>
        <div className="pcm-s"><span><b>{p.points}</b> <span>Points</span></span><span><b>{p.streak}</b> <span>Streak</span></span><span><b>{p.longest}</b> <span>Best streak</span></span></div>
      </div>
      <button type="button" className="pcm-o" onClick={onOpen} aria-label="Open my Human Pass card" />
    </div>);
}
