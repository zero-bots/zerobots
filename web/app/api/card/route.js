// GET /api/card?address=0x..(&tx=0x..)(&f=story | &format=story|x)(&own=1) -> the player's metal ZeroBots card as a PNG:
// 1200x630 for X, 1080x1350 portrait for stories. Every number is read from BNB Chain.
// Look: a brushed-metal plate per tier (bronze, silver, gold; holo = black titanium with a foil band), etched circuit lines,
// a card chip with the ZeroBots robot, engraved serial "HUMAN #0001" and the address as micro-text. No outside assets.
// own=1: the signed-in player's own card (the app sends it), so the demo wallet shows its real Agent ID name only there.
import { ImageResponse } from "next/og";
import { isAddress } from "viem";
import { font } from "../../../lib/og";
import { LogoSvg } from "../../../lib/logo";
import { getProfile } from "../../../lib/profile";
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
        <div style={{ display: "flex", fontSize: size * 0.075, color: m.soft, marginTop: 4, letterSpacing: 2 }}>HUMANSCORE</div>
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
const Waves = ({ s, c }) => <svg width={s} height={s} viewBox="0 0 24 24"><path d="M8 7a7 7 0 0 1 0 10M12 4a11 11 0 0 1 0 16M16 1.5a14 14 0 0 1 0 21" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" /></svg>;

// Etched circuit traces with nodes, faint across the plate.
function Circuit({ W, H, c }) {
  const t = [];
  for (let i = 0; i < 9; i++) {
    const y = Math.round((H * (i + 1)) / 10), x1 = Math.round((W * ((i * 37) % 60)) / 100), x2 = x1 + Math.round(W * 0.22);
    t.push({ x1, y, d: `M${x1} ${y}H${x2}l${Math.round(W * 0.04)} ${-Math.round(H * 0.04)}h${Math.round(W * 0.18)}` });
  }
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", top: 0, left: 0 }}>
      {t.map((p, i) => <path key={i} d={p.d} stroke={c} strokeOpacity=".12" strokeWidth="2" fill="none" />)}
      {t.map((p, i) => <circle key={`n${i}`} cx={p.x1} cy={p.y} r="5" fill="none" stroke={c} strokeOpacity=".2" strokeWidth="2" />)}
    </svg>);
}

// Two rows of dots from the address digits (looks like an on-chain code; carries nothing beyond the address).
function Dots({ address, n, s, c }) {
  const hex = address.slice(2).toLowerCase();
  return <div style={{ display: "flex", gap: Math.round(s * 0.5) }}>{Array.from({ length: n }, (_, i) => {
    const v = parseInt(hex[i % 40], 16);
    return <div key={i} style={{ display: "flex", flexDirection: "column", gap: Math.round(s * 0.4) }}>
      <div style={{ display: "flex", width: s, height: s, borderRadius: 99, background: c, opacity: v & 1 ? 0.85 : 0.22 }} />
      <div style={{ display: "flex", width: s, height: s, borderRadius: 99, background: c, opacity: v & 2 ? 0.85 : 0.22 }} />
    </div>;
  })}</div>;
}

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const a = q.get("address") || "", tx = q.get("tx") || "";
  const story = q.get("f") === "story" || q.get("format") === "story";
  if (!isAddress(a)) return json({ error: "need address" }, 400);
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const [p, sg, inter] = await Promise.all([getProfile(a, { own: q.get("own") === "1" }), font("SpaceGrotesk-Bold.ttf"), font("Inter-Medium.ttf")]);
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
  const stat = (v, l) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: story ? "18px 20px" : "12px 16px", borderRadius: 16, background: m.light ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.04)", border: `1px solid ${m.light ? "rgba(0,0,0,.14)" : "rgba(255,255,255,.08)"}` }}>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: story ? 44 : 32, lineHeight: 1, color: m.ink, textShadow: engr }}>{String(v)}</div>
      <div style={{ display: "flex", fontSize: story ? 17 : 13, color: m.soft, marginTop: 6, letterSpacing: 1.5 }}>{l}</div></div>);
  const stats = <div style={{ display: "flex", flex: 1, gap: story ? 12 : 10 }}>{stat(p.points, "POINTS")}{stat(p.streak, "DAY STREAK")}{stat(p.longest, "BEST STREAK")}{stat(p.days, "DAYS ACTIVE")}</div>;
  const pill = <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: story ? 20 : 16, color: m.ink, border: `2px solid ${m.light ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.25)"}`, borderRadius: 99, padding: story ? "6px 16px" : "4px 12px", letterSpacing: 2.5 }}>{`${t.label.toUpperCase()} · LV ${lv}`}</div>;
  const seal = p.isHuman ? <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: story ? 18 : 14, letterSpacing: 2, color: m.ink }}>
    <div style={{ display: "flex", width: story ? 26 : 20, height: story ? 26 : 20, borderRadius: 99, background: m.light ? "#0E1116" : "#C6FF3D", color: m.light ? "#C6FF3D" : "#0B0E11", alignItems: "center", justifyContent: "center", fontSize: story ? 16 : 12 }}>✓</div>AGENT ID VERIFIED</div> : <div style={{ display: "flex" }} />;
  const badges = p.badges.length ? <div style={{ display: "flex", gap: 8 }}>{p.badges.slice(0, 8).map((b) => <div key={b.id} style={{ display: "flex", width: story ? 44 : 34, height: story ? 44 : 34, borderRadius: 11, background: b.color, color: "#000", alignItems: "center", justifyContent: "center", fontFamily: "Space Grotesk", fontSize: story ? 17 : 13, border: "1px solid rgba(0,0,0,.3)" }}>{b.mono}</div>)}</div>
    : <div style={{ display: "flex", fontSize: story ? 16 : 13, color: m.soft, letterSpacing: 1.5 }}>NO BADGES YET</div>;
  const micro = <div style={{ display: "flex", fontSize: story ? 14 : 11, color: m.soft, letterSpacing: 2.5 }}>{`${p.address} · SOULBOUND · BNB CHAIN`}</div>;
  const proof = /^0x[0-9a-fA-F]{64}$/.test(tx) ? <div style={{ display: "flex", fontSize: story ? 16 : 12, color: m.soft, letterSpacing: 1.5 }}>{`LATEST PROOF ${short(tx)}`}</div> : null;

  const body = story ? (
    <div style={{ display: "flex", flexDirection: "column", width: CW, height: CH, padding: "52px 54px 44px" }}>
      <div style={{ display: "flex", alignItems: "center" }}><LogoSvg height={40} light={m.light} /><div style={{ display: "flex", marginLeft: "auto" }}>{pill}</div></div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 54 }}><Chip w={112} /><Waves s={44} c={m.ink} /><div style={{ display: "flex", marginLeft: "auto" }}>{seal}</div></div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 46 }}>
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: name.length > 12 ? 82 : 108, letterSpacing: -3, lineHeight: 1, color: m.ink, textShadow: engr }}>{name}</div>
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 34, color: m.soft, marginTop: 14 }}>{rank.title}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 34, marginTop: "auto" }}>
        <Gauge value={p.score} size={220} m={m} />
        <div style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1 }}>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 46, letterSpacing: 6, color: m.ink, textShadow: engr }}>{serial}</div>
          <Dots address={p.address} n={24} s={11} c={m.ink} />
          {badges}
        </div>
      </div>
      <div style={{ display: "flex", marginTop: "auto" }}>{stats}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: "auto", paddingTop: 20, borderTop: `1px solid ${line}` }}>
        {proof}{micro}
        <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 24, color: m.ink, letterSpacing: 2 }}>ONE AGENT ID · ONE PLAYER<span style={{ display: "flex", marginLeft: "auto" }}>zerobots.network</span></div>
      </div>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", width: CW, height: CH, padding: "30px 40px 26px" }}>
      <div style={{ display: "flex", alignItems: "center" }}><LogoSvg height={30} light={m.light} /><div style={{ display: "flex", marginLeft: 20 }}>{seal}</div><div style={{ display: "flex", marginLeft: "auto" }}>{pill}</div></div>
      <div style={{ display: "flex", alignItems: "center", marginTop: 22, gap: 30 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}><Chip w={80} /><Waves s={32} c={m.ink} /></div>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: name.length > 14 ? 56 : 72, letterSpacing: -2.5, lineHeight: 1, color: m.ink, textShadow: engr, marginTop: 20 }}>{name}</div>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 24, color: m.soft, marginTop: 8 }}>{rank.title}</div>
        </div>
        <Gauge value={p.score} size={176} m={m} />
      </div>
      <div style={{ display: "flex", marginTop: 20 }}>{stats}</div>
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: "auto" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 28, letterSpacing: 5, color: m.ink, textShadow: engr }}>{serial}</div>
          {proof}{micro}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, marginLeft: "auto" }}>{badges}<Dots address={p.address} n={16} s={8} c={m.ink} /></div>
      </div>
    </div>);

  const img = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: pad, fontFamily: "Inter", background: "radial-gradient(circle at 80% 0%, #1d2a10, #07090B 70%)" }}>
      <div style={{ display: "flex", position: "relative", width: CW, height: CH, borderRadius: story ? 44 : 32, background: m.plate, border: `2px solid ${m.edge}`, boxShadow: "0 30px 80px rgba(0,0,0,.6)", overflow: "hidden" }}>
        {/* brushed metal: fine horizontal lines */}
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: CW, height: CH, backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0px, rgba(255,255,255,.07) 1px, rgba(0,0,0,.03) 1px, rgba(0,0,0,.03) 3px)" }} />
        <Circuit W={CW} H={CH} c={m.light ? "#000000" : "#C6FF3D"} />
        {/* frozen holographic sheen */}
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: CW, height: CH, backgroundImage: FOIL, opacity: tierKey === "holo" ? 1 : 0.55 }} />
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0 }}>{body}</div>
      </div>
    </div>,
    { width: W, height: H, fonts: [{ name: "Space Grotesk", data: sg, weight: 700 }, { name: "Inter", data: inter, weight: 500 }] },
  );
  img.headers.set("cache-control", "public, max-age=60, s-maxage=60");
  return img;
}
