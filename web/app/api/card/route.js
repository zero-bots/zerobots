// GET /api/card?address=0x..(&tx=0x..)(&f=story | &format=story|x)(&own=<token>) -> the player's metal ZeroBots card as a PNG:
// 1200x630 for X, 1080x1350 portrait for stories. Every number is read from BNB Chain.
// Look (K1, owner pick 2026-12-16): matte black card, the metal rim shows the tier (bronze, silver = graphite K1, gold; Legend = lime holo),
// name, HumanScore ring, one stats row and the serial "HUMAN #0001". No outside assets.
// own=<token>: owner token from a verified sign-in; only then does the card show the Agent ID name (others see the short address).
import { ImageResponse } from "next/og";
import { isAddress } from "viem";
import { font } from "../../../lib/og";
import { LogoSvg } from "../../../lib/logo";
import { getProfile } from "../../../lib/profile";
import { ownOk } from "../../../lib/login";
import { configured, json } from "../../../lib/chain";
import { rankOf, levelOf, TIER } from "../../../lib/rank";
import { K1Card, K1_RIM, K1_INK, K1_MUTE } from "../../../lib/k1";

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
// Rim metal per tier (the face is always K1 matte black, so text is light on every tier).
const RIM = {
  bronze: "linear-gradient(160deg, #F3C99A 0%, #9A6438 18%, #4A2C17 50%, #8A5530 82%, #E0A873 100%)",
  silver: K1_RIM,
  gold: "linear-gradient(160deg, #FFF1C2 0%, #C9952B 18%, #7A520F 50%, #B9861F 82%, #FFE39A 100%)",
  holo: "linear-gradient(160deg, #C6FF3D 0%, #5FD3E6 30%, #B57BFF 55%, #FFD15C 78%, #C6FF3D 100%)",
};
const INK = { ink: K1_INK, soft: "#9AA3B0", light: false };

function Gauge({ value, size, m }) {
  const s = size * 0.075, r = size / 2 - s, c = 2 * Math.PI * r;
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={m.light ? "rgba(0,0,0,.16)" : "rgba(255,255,255,.1)"} strokeWidth={s} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={m.light ? "#0E1116" : "#C6FF3D"} strokeWidth={s} strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={`${c * (1 - Math.min(100, value) / 100)}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: size, height: size, flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: size * 0.36, lineHeight: 1, color: m.ink }}>{value}</div>
        <div style={{ display: "flex", fontSize: size * 0.06, color: m.soft, marginTop: 6, letterSpacing: 1.5 }}>HUMANSCORE</div>
      </div>
    </div>);
}

// Signal mark next to the chip, like a contactless symbol.

// Etched circuit traces with nodes, faint across the plate.

// Two rows of dots from the address digits (looks like an on-chain code; carries nothing beyond the address).

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const a = q.get("address") || ""; // &tx= is accepted for old links and ignored
  const story = q.get("f") === "story" || q.get("format") === "story";
  if (!isAddress(a)) return json({ error: "need address" }, 400);
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const own = ownOk(a, q.get("own"));
  const [p, sg, sgm] = await Promise.all([getProfile(a, { own }), font("SpaceGrotesk-Bold.ttf"), font("SpaceGrotesk-Medium.ttf")]);
  const rank = rankOf({ score: p.score, hasPass: p.hasPass, longest: p.longest, badges: p.badges.length }), lv = levelOf(p.points);
  // tier preview for design checks only, never on the live site (a shared card must show the real tier)
  const tierKey = process.env.VERCEL_ENV !== "production" && RIM[q.get("tier")] ? q.get("tier") : rank.tier;
  const t = TIER[tierKey], m = INK, rim = RIM[tierKey] || RIM.silver;
  const W = story ? 1080 : 1200, H = story ? 1350 : 630;
  const pad = story ? 46 : 26, CW = W - pad * 2, CH = H - pad * 2, RW = story ? 8 : 6, FW = CW - RW * 2, FH = CH - 8 - RW * 2; // FW x FH: the card face inside the rim
  const engr = m.light ? "0 1px 0 rgba(255,255,255,.55)" : "0 1px 0 rgba(0,0,0,.6)";
  const name = (own && p.name) || short(p.address); // only the verified owner sees a name; never the brand as a person's name (owner 2026-12-17)
  const serial = p.hasPass ? `HUMAN #${String(p.passId).padStart(4, "0")}` : "PLAYER";
  const line = m.light ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.1)";
  // one slim stats row: value over label, thin dividers, no boxes
  const stat = (v, l, first) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingLeft: first ? 0 : (story ? 28 : 22), borderLeft: first ? "0" : `1px solid ${line}` }}>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: story ? 52 : 36, lineHeight: 1, color: m.ink, textShadow: engr }}>{String(v)}</div>
      <div style={{ display: "flex", fontSize: story ? 17 : 13, color: m.soft, marginTop: 8, letterSpacing: 2 }}>{l}</div></div>);
  const stats = <div style={{ display: "flex", flex: 1, gap: story ? 28 : 22 }}>{stat(p.points, "POINTS", true)}{stat(p.streak, "DAY STREAK")}{stat(p.days, "DAYS ACTIVE")}</div>;
  const pill = <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: story ? 24 : 19, color: m.ink, border: `2px solid ${m.light ? "rgba(0,0,0,.3)" : "rgba(255,255,255,.22)"}`, borderRadius: 99, padding: story ? "8px 20px" : "6px 15px", letterSpacing: 2.5 }}>{`${t.label.toUpperCase()} · LV ${lv}`}</div>;
  const ck = story ? 30 : 22; // drawn tick: the font has no ✓ glyph (it rendered as a box)
  const check = p.isHuman ? <div style={{ display: "flex", width: ck, height: ck, borderRadius: 99, background: "#C6FF3D", alignItems: "center", justifyContent: "center" }}><svg width={ck * 0.6} height={ck * 0.6} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#0B0E11" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg></div> : null;
  const foot = (fs) => (
    <div style={{ display: "flex", alignItems: "center", gap: 16, paddingTop: story ? 24 : 16, borderTop: `1px solid ${line}` }}>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: fs, letterSpacing: 4, color: m.ink, textShadow: engr }}>{serial}</div>
      <div style={{ display: "flex", fontSize: fs * 0.6, letterSpacing: 2, color: m.soft }}>{short(p.address)}</div>
      <div style={{ display: "flex", marginLeft: "auto", fontFamily: "Space Grotesk", fontSize: fs * 0.75, color: m.ink, letterSpacing: 1 }}>zerobots.network</div>
    </div>);

  const body = story ? (
    <div style={{ display: "flex", flexDirection: "column", width: FW, height: FH, padding: "56px 60px 48px" }}>
      <div style={{ display: "flex", alignItems: "center" }}><LogoSvg height={62} light={m.light} /><div style={{ display: "flex", marginLeft: "auto" }}>{pill}</div></div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 150 }}>
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: name.length > 12 ? 84 : 112, letterSpacing: -3, lineHeight: 1, color: m.ink, textShadow: engr }}>{name}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "Space Grotesk", fontSize: 34, color: m.soft, marginTop: 18 }}>{check}{rank.title}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 48, marginTop: "auto" }}>
        <Gauge value={p.score} size={230} m={m} />
        {stats}
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>{foot(40)}</div>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", width: FW, height: FH, padding: "34px 44px 28px" }}>
      <div style={{ display: "flex", alignItems: "center" }}><LogoSvg height={46} light={m.light} /><div style={{ display: "flex", marginLeft: "auto" }}>{pill}</div></div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: name.length > 14 ? 58 : 74, letterSpacing: -2.5, lineHeight: 1, color: m.ink, textShadow: engr }}>{name}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "Space Grotesk", fontSize: 24, color: m.soft, marginTop: 10 }}>{check}{rank.title}</div>
          <div style={{ display: "flex", marginTop: 34 }}>{stats}</div>
        </div>
        <Gauge value={p.score} size={190} m={m} />
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>{foot(26)}</div>
    </div>);

  const img = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: pad, fontFamily: "Space Grotesk", fontWeight: 500, background: "radial-gradient(circle at 80% 0%, #1d2a10, #07090B 70%)" }}>
      <K1Card w={CW} h={CH - 8} radius={story ? 44 : 32} rim={rim} rimW={RW} glow={story ? 900 : 620}>
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0 }}>{body}</div>
      </K1Card>
    </div>,
    { width: W, height: H, fonts: [{ name: "Space Grotesk", data: sg, weight: 700 }, { name: "Space Grotesk", data: sgm, weight: 500 }] },
  );
  img.headers.set("cache-control", "public, max-age=300, s-maxage=300, stale-while-revalidate=86400"); // the app warms it before Share is tapped
  return img;
}
