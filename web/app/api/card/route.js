// GET /api/card?address=0x..(&tx=0x..)(&f=story) -> collectible profile card PNG: 1200x675, or 1080x1350 with f=story.
// Same design as components/ProfileCard.js; every number is read from BNB Chain.
import { ImageResponse } from "next/og";
import { isAddress } from "viem";
import { OgLogo, GRID, font } from "../../../lib/og";
import { getProfile } from "../../../lib/profile";
import { configured, json } from "../../../lib/chain";
import { rankOf, levelOf, avatarOf, TIER } from "../../../lib/rank";

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const INK = "#F2F4F7", MUTE = "#9AA3B0";

function Avatar({ address, size }) {
  return (
    <div style={{ display: "flex", width: size, height: size, borderRadius: size * 0.2, background: "radial-gradient(circle at 50% 40%, #1e2a14, #0b0e12)", border: "2px solid #ffffff18", alignItems: "center", justifyContent: "center" }}>
      <svg width={size * 0.8} height={size * 0.8} viewBox="0 0 9 9">{avatarOf(address).map((p, i) => <rect key={i} x={p.x + 0.06} y={p.y + 0.06} width=".88" height=".88" rx=".16" fill={p.c} />)}</svg>
    </div>);
}
function Ring({ value, size, color }) {
  const s = size * 0.085, r = size / 2 - s, c = 2 * Math.PI * r;
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1B2029" strokeWidth={s} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={s} strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={`${c * (1 - value / 100)}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: size, height: size, flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: size * 0.34, lineHeight: 1 }}>{value}</div>
        <div style={{ display: "flex", fontSize: size * 0.085, color: MUTE, marginTop: 4 }}>HumanScore</div>
      </div>
    </div>);
}
const Flame = ({ s }) => <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z" fill="#FF8A3D" /><path d="M12 12c.6 2 3 3 3 5.5a3 3 0 0 1-6 0c0-1.5 1-2.5 1.5-3.5.2 1 .8 1.5 1.5 1.5 0-1.3-.4-2.3 0-3.5z" fill="#FFD15C" /></svg>;

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const a = q.get("address") || "", tx = q.get("tx") || "", story = q.get("f") === "story";
  if (!isAddress(a)) return json({ error: "need address" }, 400);
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const [p, sg, inter, silk] = await Promise.all([getProfile(a), font("SpaceGrotesk-Bold.ttf"), font("Inter-Medium.ttf"), font("Silkscreen-Bold.ttf")]);
  const rank = rankOf({ score: p.score, hasPass: p.hasPass, longest: p.longest, badges: p.badges.length }), t = TIER[rank.tier], lv = levelOf(p.points);
  const W = story ? 1080 : 1200, H = story ? 1350 : 675, k = story ? 0.9 : 1;
  const frame = rank.tier === "holo" ? "linear-gradient(135deg, #C6FF3D, #5FD3E6 35%, #B57BFF 65%, #C6FF3D)" : `linear-gradient(135deg, ${t.a}, ${t.b} 45%, ${t.a} 70%, ${t.b})`;
  const stat = (v, l, icon) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: `${16 * k}px ${20 * k}px`, borderRadius: 20, background: "#0E1116", border: "1px solid #232A34" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "Space Grotesk", fontSize: 46 * k, lineHeight: 1 }}>{icon}{v}</div>
      <div style={{ display: "flex", fontSize: 19 * k, color: MUTE, marginTop: 8 }}>{l}</div></div>);
  const stats = [stat(p.points, "points"), stat(p.streak, "day streak", p.streak > 0 ? <Flame s={36 * k} /> : null), stat(p.longest, "best streak"), stat(p.days, "days active")];
  const name = <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: "Space Grotesk", fontSize: (p.name ? 68 : 58) * k, letterSpacing: -2, lineHeight: 1.05 }}>{p.name || short(p.address)}
    {p.isHuman && <div style={{ display: "flex", width: 40 * k, height: 40 * k, borderRadius: 99, background: "#C6FF3D", color: "#0B0E11", fontSize: 24 * k, alignItems: "center", justifyContent: "center" }}>✓</div>}</div>;
  const who = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: story ? "center" : "flex-start" }}>
      {name}
      <div style={{ display: "flex", fontSize: 32 * k, color: t.a, marginTop: 8, fontFamily: "Space Grotesk" }}>{rank.title}</div>
      <div style={{ display: "flex", fontSize: 22 * k, color: MUTE, marginTop: 6 }}>{short(p.address)}{p.hasPass ? ` · Human #${p.passId}` : ""}</div>
    </div>);
  const badgeRow = (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {p.badges.length ? p.badges.slice(0, 8).map((b) => <div key={b.id} style={{ display: "flex", width: 52 * k, height: 52 * k, borderRadius: 15, background: b.color, color: "#000", alignItems: "center", justifyContent: "center", fontFamily: "Space Grotesk", fontSize: 20 * k }}>{b.mono}</div>)
        : <div style={{ display: "flex", fontSize: 20 * k, color: MUTE }}>No badges yet</div>}
    </div>);
  const foot = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: story ? "center" : "flex-end", fontSize: 20 * k, color: MUTE }}>
      {/^0x[0-9a-fA-F]{64}$/.test(tx) && <div style={{ display: "flex" }}>Latest proof <span style={{ display: "flex", color: "#C6FF3D", marginLeft: 8 }}>{short(tx)}</span></div>}
      <div style={{ display: "flex" }}>zerobots.network · Soulbound on BNB Chain</div>
    </div>);
  const top = (
    <div style={{ display: "flex", alignItems: "center" }}>
      <OgLogo size={46 * k} />
      <div style={{ display: "flex", marginLeft: "auto", fontSize: 20 * k, color: t.a, border: `2px solid ${t.a}66`, borderRadius: 99, padding: "6px 18px", letterSpacing: 2, fontFamily: "Space Grotesk" }}>{`${t.label.toUpperCase()} · LV ${lv}`}</div>
    </div>);
  const inner = story ? (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "stretch" }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <OgLogo size={40} />
        <div style={{ display: "flex", marginLeft: 18, fontSize: 22, color: p.isHuman ? "#C6FF3D" : MUTE }}>{p.isHuman ? "· Verified human" : "· Player"}</div>
        <div style={{ display: "flex", marginLeft: "auto", fontSize: 22, color: t.a, border: `2px solid ${t.a}66`, borderRadius: 99, padding: "6px 18px", letterSpacing: 2, fontFamily: "Space Grotesk" }}>{`${t.label.toUpperCase()} · LV ${lv}`}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 56 }}>
        <Avatar address={p.address} size={230} />
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 34, fontFamily: "Space Grotesk", fontSize: (p.name || "").length > 12 ? 76 : 104, letterSpacing: -3, lineHeight: 1 }}>{p.name || short(p.address)}</div>
        <div style={{ display: "flex", fontSize: 38, color: t.a, marginTop: 16, fontFamily: "Space Grotesk" }}>{rank.title}</div>
        <div style={{ display: "flex", marginTop: 34 }}><Ring value={p.score} size={210} color={t.a} /></div>
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 40 }}>{stats}</div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 34 }}>{badgeRow}</div>
      <div style={{ display: "flex", alignItems: "center", marginTop: "auto", paddingTop: 22, borderTop: "1px solid #ffffff18", fontSize: 24, color: MUTE }}>
        <div style={{ display: "flex", fontFamily: "Space Grotesk", color: INK }}>{p.name ? `${p.name}` : short(p.address)}</div>
        <div style={{ display: "flex", marginLeft: 14 }}>{p.hasPass ? `Human #${p.passId}` : ""}</div>
        <div style={{ display: "flex", marginLeft: "auto" }}>zerobots.network</div>
      </div>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      {top}
      <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 44 }}>
        <Avatar address={p.address} size={200} />
        <div style={{ display: "flex", flex: 1 }}>{who}</div>
        <Ring value={p.score} size={200} color={t.a} />
      </div>
      <div style={{ display: "flex", gap: 14, marginTop: 48 }}>{stats}</div>
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: "auto" }}>{badgeRow}<div style={{ display: "flex", marginLeft: "auto" }}>{foot}</div></div>
    </div>);
  const img = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 14, background: frame, fontFamily: "Inter", color: INK }}>
      <div style={{ display: "flex", flex: 1, borderRadius: 34, padding: story ? "54px 56px" : "40px 52px",
        backgroundColor: "#0A0C0F", backgroundImage: `radial-gradient(700px 480px at 85% 10%, ${t.a}30, transparent), radial-gradient(500px 400px at 5% 95%, #c6ff3d12, transparent), ${GRID}`, backgroundSize: "100% 100%, 100% 100%, 56px 56px, 56px 56px" }}>
        {inner}
      </div>
    </div>,
    { width: W, height: H, fonts: [{ name: "Space Grotesk", data: sg, weight: 700 }, { name: "Inter", data: inter, weight: 500 }, { name: "Silkscreen", data: silk, weight: 700 }] },
  );
  img.headers.set("cache-control", "public, max-age=60, s-maxage=60");
  return img;
}
