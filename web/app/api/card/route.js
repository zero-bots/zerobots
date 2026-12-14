// GET /api/card?address=0x..(&tx=0x..)(&f=story | &format=story|x)(&own=<token>) -> the player's metal ZeroBots card as a PNG:
// 1200x630 for X, 1080x1350 portrait for stories. Every number is read from BNB Chain.
// Look: a brushed-metal plate per tier (bronze, silver, gold; holo = black titanium) with one soft foil sheen, a card chip
// with the ZeroBots robot, the name, HumanScore ring, one stats row and the engraved serial "HUMAN #0001". No outside assets.
// own=<token>: owner token from a verified sign-in; only then does the card show the Agent ID name (others see the short address).
import { ImageResponse } from "next/og";
import { isAddress } from "viem";
import { font } from "../../../lib/og";
import { LogoSvg } from "../../../lib/logo";
import { getProfile } from "../../../lib/profile";
import { ownOk } from "../../../lib/login";
import { configured, json } from "../../../lib/chain";
import { rankOf, levelOf, TIER } from "../../../lib/rank";

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
// Metal per tier: plate gradient, ink (engraved text), soft ink, edge highlight, light = dark text on a bright metal.
const METAL = {
  bronze: { plate: "linear-gradient(135deg, #4A2C17 0%, #9A6438 22%, #E0A873 42%, #8A5530 62%, #C98A4B 80%, #5A3519 100%)", ink: "#1C0F06", soft: "#3B2210", edge: "#F3C99A", light: true },
  silver: { plate: "linear-gradient(135deg, #7C8591 0%, #C7CED8 20%, #F5F8FB 38%, #A9B2BE 56%, #E2E7EE 74%, #8A939F 100%)", ink: "#0E1116", soft: "#3A424D", edge: "#FFFFFF", light: true },
  gold: { plate: "linear-gradient(135deg, #7A520F 0%, #C9952B 20%, #FFE39A 40%, #B9861F 58%, #F1C75A 76%, #8A5E12 100%)", ink: "#2A1A02", soft: "#5A3D08", edge: "#FFF1C2", light: true },
  holo: { plate: "linear-gradient(135deg, #07090B 0%, #1A1E24 26%, #2C323B 44%, #12161B 62%, #22272F 80%, #07090B 100%)", ink: "#F2F4F7", soft: "#9AA3B0", edge: "#5A636F", light: false },
};
const FOIL = "linear-gradient(115deg, transparent 18%, rgba(198,255,61,.22) 30%, rgba(95,211,230,.22) 40%, rgba(181,123,255,.20) 50%, rgba(255,209,92,.16) 58%, transparent 70%)";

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

// Card chip in gold, with the ZeroBots robot etched between the contacts.
function Chip({ w }) {
  const h = Math.round(w * 0.76);
  return (
    <div style={{ display: "flex", width: w, height: h, borderRadius: w * 0.16, background: "linear-gradient(135deg, #8A6516, #F7D978 30%, #C99A2E 55%, #FFE9A6 75%, #9C7319)", border: "1px solid rgba(0,0,0,.35)" }}>
      <svg width={w} height={h} viewBox="0 0 100 76">
        <path d="M0 26h30M0 50h30M70 26h30M70 50h30M30 0v76M70 0v76" stroke="rgba(60,40,0,.45)" strokeWidth="2" fill="none" />
        <rect x="34" y="16" width="32" height="44" rx="6" fill="rgba(60,40,0,.16)" stroke="rgba(60,40,0,.5)" strokeWidth="2" />
        {[[47.5, 20], [41, 27], [47.5, 27], [54, 27], [39, 34], [56, 34], [44, 34], [51, 34], [41, 41], [54, 41], [44, 48], [47.5, 48], [51, 48]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="5" height="5" rx="1" fill="rgba(40,26,0,.75)" />)}
      </svg>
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
  const [p, sg, sgm] = await Promise.all([getProfile(a, { own: ownOk(a, q.get("own")) }), font("SpaceGrotesk-Bold.ttf"), font("SpaceGrotesk-Medium.ttf")]);
  const rank = rankOf({ score: p.score, hasPass: p.hasPass, longest: p.longest, badges: p.badges.length }), lv = levelOf(p.points);
  // tier preview for design checks only, never on the live site (a shared card must show the real tier)
  const tierKey = process.env.VERCEL_ENV !== "production" && METAL[q.get("tier")] ? q.get("tier") : rank.tier;
  const t = TIER[tierKey], m = METAL[tierKey] || METAL.silver;
  const W = story ? 1080 : 1200, H = story ? 1350 : 630;
  const pad = story ? 46 : 26, CW = W - pad * 2, CH = H - pad * 2;
  const engr = m.light ? "0 1px 0 rgba(255,255,255,.55)" : "0 1px 0 rgba(0,0,0,.6)";
  const name = p.name || short(p.address);
  const serial = p.hasPass ? `HUMAN #${String(p.passId).padStart(4, "0")}` : "PLAYER";
  const line = m.light ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.1)";
  // one slim stats row: value over label, thin dividers, no boxes
  const stat = (v, l, first) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingLeft: first ? 0 : (story ? 28 : 22), borderLeft: first ? "0" : `1px solid ${line}` }}>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: story ? 52 : 36, lineHeight: 1, color: m.ink, textShadow: engr }}>{String(v)}</div>
      <div style={{ display: "flex", fontSize: story ? 17 : 13, color: m.soft, marginTop: 8, letterSpacing: 2 }}>{l}</div></div>);
  const stats = <div style={{ display: "flex", flex: 1, gap: story ? 28 : 22 }}>{stat(p.points, "POINTS", true)}{stat(p.streak, "DAY STREAK")}{stat(p.days, "DAYS ACTIVE")}</div>;
  const pill = <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: story ? 20 : 16, color: m.ink, border: `2px solid ${m.light ? "rgba(0,0,0,.3)" : "rgba(255,255,255,.22)"}`, borderRadius: 99, padding: story ? "6px 16px" : "4px 12px", letterSpacing: 2.5 }}>{`${t.label.toUpperCase()} · LV ${lv}`}</div>;
  const check = p.isHuman ? <div style={{ display: "flex", width: story ? 30 : 22, height: story ? 30 : 22, borderRadius: 99, background: m.light ? "#0E1116" : "#C6FF3D", color: m.light ? "#C6FF3D" : "#0B0E11", alignItems: "center", justifyContent: "center", fontSize: story ? 18 : 13 }}>✓</div> : null;
  const foot = (fs) => (
    <div style={{ display: "flex", alignItems: "center", gap: 16, paddingTop: story ? 24 : 16, borderTop: `1px solid ${line}` }}>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: fs, letterSpacing: 4, color: m.ink, textShadow: engr }}>{serial}</div>
      <div style={{ display: "flex", fontSize: fs * 0.6, letterSpacing: 2, color: m.soft }}>{short(p.address)}</div>
      <div style={{ display: "flex", marginLeft: "auto", fontFamily: "Space Grotesk", fontSize: fs * 0.75, color: m.ink, letterSpacing: 1 }}>zerobots.network</div>
    </div>);

  const body = story ? (
    <div style={{ display: "flex", flexDirection: "column", width: CW, height: CH, padding: "56px 60px 48px" }}>
      <div style={{ display: "flex", alignItems: "center" }}><LogoSvg height={40} light={m.light} /><div style={{ display: "flex", marginLeft: "auto" }}>{pill}</div></div>
      <div style={{ display: "flex", marginTop: 72 }}><Chip w={120} /></div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 52 }}>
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
    <div style={{ display: "flex", flexDirection: "column", width: CW, height: CH, padding: "34px 44px 28px" }}>
      <div style={{ display: "flex", alignItems: "center" }}><LogoSvg height={30} light={m.light} /><div style={{ display: "flex", marginLeft: "auto" }}>{pill}</div></div>
      <div style={{ display: "flex", alignItems: "center", marginTop: 24, gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <Chip w={76} />
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: name.length > 14 ? 58 : 74, letterSpacing: -2.5, lineHeight: 1, color: m.ink, textShadow: engr, marginTop: 22 }}>{name}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "Space Grotesk", fontSize: 24, color: m.soft, marginTop: 10 }}>{check}{rank.title}</div>
          <div style={{ display: "flex", marginTop: 26 }}>{stats}</div>
        </div>
        <Gauge value={p.score} size={190} m={m} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>{foot(26)}</div>
    </div>);

  const img = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: pad, fontFamily: "Space Grotesk", fontWeight: 500, background: "radial-gradient(circle at 80% 0%, #1d2a10, #07090B 70%)" }}>
      <div style={{ display: "flex", position: "relative", width: CW, height: CH, borderRadius: story ? 44 : 32, background: m.plate, border: `2px solid ${m.edge}`, boxShadow: "0 30px 80px rgba(0,0,0,.6)", overflow: "hidden" }}>
        {/* brushed metal: fine horizontal lines */}
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: CW, height: CH, backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0px, rgba(255,255,255,.07) 1px, rgba(0,0,0,.03) 1px, rgba(0,0,0,.03) 3px)" }} />
        {/* frozen holographic sheen */}
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: CW, height: CH, backgroundImage: FOIL, opacity: tierKey === "holo" ? 0.75 : 0.35 }} />
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0 }}>{body}</div>
      </div>
    </div>,
    { width: W, height: H, fonts: [{ name: "Space Grotesk", data: sg, weight: 700 }, { name: "Space Grotesk", data: sgm, weight: 500 }] },
  );
  img.headers.set("cache-control", "public, max-age=300, s-maxage=300, stale-while-revalidate=86400"); // the app warms it before Share is tapped
  return img;
}
