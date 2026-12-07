// GET /api/card?address=0x..(&tx=0x..) -> 1200x675 PNG share card in the site fonts; every number is read from BNB Chain.
import { ImageResponse } from "next/og";
import { isAddress } from "viem";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { RobotSvg, GRID } from "../../../lib/og";
import { getProfile } from "../../../lib/profile";
import { configured, json } from "../../../lib/chain";

const font = (f) => readFile(fileURLToPath(new URL(`../../../lib/fonts/${f}`, import.meta.url)));
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const a = q.get("address") || "", tx = q.get("tx") || "";
  if (!isAddress(a)) return json({ error: "need address" }, 400);
  if (!configured()) return json({ error: "contracts not configured yet" }, 503);
  const [p, sg, inter, silk] = await Promise.all([getProfile(a), font("SpaceGrotesk-Bold.ttf"), font("Inter-Medium.ttf"), font("Silkscreen-Bold.ttf")]);
  const R = 140, S = 26, C = 2 * Math.PI * R;
  const stat = (v, l) => (
    <div style={{ display: "flex", flexDirection: "column", padding: "20px 28px", borderRadius: 22, background: "#0E1116", border: "1px solid #232A34", minWidth: 170 }}>
      <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 58, lineHeight: 1 }}>{v}</div><div style={{ display: "flex", fontSize: 22, color: "#9AA3B0", marginTop: 8 }}>{l}</div></div>);
  const img = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "56px 72px", color: "#F2F4F7", fontFamily: "Inter",
      backgroundColor: "#0A0C0F", backgroundImage: `radial-gradient(700px 480px at 85% 15%, #c6ff3d33, transparent), radial-gradient(500px 400px at 5% 95%, #c6ff3d14, transparent), ${GRID}`, backgroundSize: "100% 100%, 100% 100%, 56px 56px, 56px 56px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <RobotSvg height={48} /><div style={{ display: "flex", fontFamily: "Silkscreen", fontSize: 30, letterSpacing: 4 }}>ZEROBOTS</div>
        <div style={{ display: "flex", marginLeft: "auto", fontSize: 22, color: p.isHuman ? "#C6FF3D" : "#FF6B5A", border: `1px solid ${p.isHuman ? "#3a4a1c" : "#5a2a24"}`, borderRadius: 99, padding: "8px 20px", background: p.isHuman ? "#141c0d" : "#1F1414" }}>
          {p.isHuman ? "Verified human on BNB Chain ✓" : "Not verified yet"}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 64, flex: 1 }}>
        <div style={{ display: "flex", position: "relative", width: 2 * R + S, height: 2 * R + S }}>
          <svg width={2 * R + S} height={2 * R + S} viewBox={`0 0 ${2 * R + S} ${2 * R + S}`}>
            <circle cx={R + S / 2} cy={R + S / 2} r={R} fill="none" stroke="#1B2029" strokeWidth={S} />
            <circle cx={R + S / 2} cy={R + S / 2} r={R} fill="none" stroke="#C6FF3D" strokeWidth={S} strokeLinecap="round" strokeDasharray={`${C}`} strokeDashoffset={`${C * (1 - p.score / 100)}`} transform={`rotate(-90 ${R + S / 2} ${R + S / 2})`} />
          </svg>
          <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: 2 * R + S, height: 2 * R + S, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 116, lineHeight: 1 }}>{p.score}</div><div style={{ display: "flex", fontSize: 22, color: "#9AA3B0", marginTop: 6 }}>HumanScore</div></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#9AA3B0" }}>{p.hasPass ? `Human Pass #${String(p.passId).padStart(6, "0")}` : "ZeroBots player"}</div>
          <div style={{ display: "flex", fontFamily: "Space Grotesk", fontSize: 76, letterSpacing: -2, marginTop: 4 }}>{short(p.address)}</div>
          <div style={{ display: "flex", gap: 14, marginTop: 24 }}>{stat(p.streak, "day streak")}{stat(p.points, "points")}{stat(p.badges.length, "badges")}</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {p.badges.slice(0, 8).map((b) => <div key={b.id} style={{ display: "flex", width: 52, height: 52, borderRadius: 15, background: b.color, color: "#000", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Space Grotesk", fontSize: 20 }}>{b.mono}</div>)}
        <div style={{ display: "flex", marginLeft: "auto", display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 22, color: "#9AA3B0" }}>
          {/^0x[0-9a-fA-F]{64}$/.test(tx) && <div style={{ display: "flex" }}>Latest proof <span style={{ display: "flex", color: "#C6FF3D", marginLeft: 8, fontFamily: "Space Grotesk" }}>{short(tx)}</span></div>}
          <div style={{ display: "flex" }}>zerobots.network · One Agent ID, one player.</div>
        </div>
      </div>
    </div>,
    { width: 1200, height: 675, fonts: [{ name: "Space Grotesk", data: sg, weight: 700 }, { name: "Inter", data: inter, weight: 500 }, { name: "Silkscreen", data: silk, weight: 700 }] },
  );
  img.headers.set("cache-control", "public, max-age=60, s-maxage=60");
  return img;
}
