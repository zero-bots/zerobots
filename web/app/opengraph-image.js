import { ImageResponse } from "next/og";
import { RobotSvg, GRID } from "../lib/og";

export const alt = "ZeroBots — Zero bots. Real players.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: "0 90px", gap: 70, color: "#F2F4F7",
      backgroundColor: "#0A0C0F", backgroundImage: `radial-gradient(600px 400px at 85% 15%, #c6ff3d2e, transparent), ${GRID}`, backgroundSize: "100% 100%, 56px 56px, 56px 56px" }}>
      <RobotSvg height={300} />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 30, letterSpacing: 6, color: "#9AA3B0" }}>ZEROBOTS</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, marginTop: 14 }}>Zero bots.</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, color: "#C6FF3D" }}>Real players.</div>
        <div style={{ fontSize: 28, color: "#9AA3B0", marginTop: 30 }}>Quests for Binance Agent ID holders · zerobots.network</div>
      </div>
    </div>,
    size,
  );
}
