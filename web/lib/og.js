// Shared pixel robot for generated images (next/og): same pixels as components/Robot.js.
const W = [[30,10],[20,20],[30,20],[40,20],[10,30],[50,30],[0,40],[10,40],[50,40],[60,40],[0,50],[10,50],[50,50],[60,50],[10,60],[50,60],[10,70],[50,70],[20,80],[30,80],[40,80]];
const L = [[30,0],[40,40],[30,50],[20,60]];
export function RobotSvg({ height }) {
  return (
    <svg width={(height * 69) / 89} height={height} viewBox="0 0 69 89">
      {W.map(([x, y]) => <rect key={`w${x}-${y}`} x={x} y={y} width="9" height="9" rx="1.5" fill="#F2F4F7" />)}
      {L.map(([x, y]) => <rect key={`l${x}-${y}`} x={x} y={y} width="9" height="9" rx="1.5" fill="#C6FF3D" />)}
    </svg>
  );
}
// Same rects as public/logo/zerobots-logo_dark.svg (final pixel logo), drawn inline because next/og cannot load an <img> from the site.
export function OgLogo({ size }) { return <LogoSvg height={size} />; }
export const GRID = "linear-gradient(#ffffff0d 1px, transparent 1px), linear-gradient(90deg, #ffffff0d 1px, transparent 1px)";

import { LogoSvg } from "./logo";
// Social cards in the website's own fonts (Space Grotesk headlines and body, pixel logo from lib/logoWord.js), 1200x630.
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const font = (f) => readFile(join(process.cwd(), "lib/fonts", f)); // cwd = web/ at build and on Vercel (fonts traced in next.config)
export const OG_SIZE = { width: 1200, height: 630 };

export async function ogCard({ lines, lime, sub, strong, tag, robot }, size = OG_SIZE) { // strong: white bold start of `sub`; robot: big robot mark on the right
  const [sg, sgm, silk] = await Promise.all([font("SpaceGrotesk-Bold.ttf"), font("SpaceGrotesk-Medium.ttf"), font("Silkscreen-Bold.ttf")]);
  const k = size.width / 1200;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: `${70 * k}px ${84 * k}px`, color: "#F2F4F7", fontFamily: "Space Grotesk", fontWeight: 500,
      backgroundColor: "#0A0C0F", backgroundImage: `radial-gradient(700px 480px at 82% 18%, #c6ff3d33, transparent), radial-gradient(500px 400px at 5% 95%, #c6ff3d14, transparent), ${GRID}`, backgroundSize: "100% 100%, 100% 100%, 56px 56px, 56px 56px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 * k }}>
        <OgLogo size={60 * k} />
        {tag && <div style={{ marginLeft: "auto", fontSize: 22 * k, color: "#C6FF3D", border: "1px solid #3a4a1c", borderRadius: 99, padding: `${8 * k}px ${20 * k}px`, background: "#141c0d" }}>{tag}</div>}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Space Grotesk", fontSize: (robot ? 104 : 92) * k, lineHeight: 1.02, letterSpacing: -2.5 * k }}>
          {lines.map((l) => <div key={l}>{l}</div>)}
          {lime && <div style={{ color: "#C6FF3D" }}>{lime}</div>}
        </div>
        {robot && <div style={{ display: "flex", padding: 30 * k, borderRadius: 999, background: "radial-gradient(circle, #c6ff3d40, transparent 68%)" }}><RobotSvg height={230 * k} /></div>}
      </div>
      <div style={{ display: "flex", fontSize: 28 * k, color: "#9AA3B0" }}>{strong && <span style={{ color: "#F2F4F7", fontWeight: 700, fontFamily: "Space Grotesk", marginRight: 8 * k }}>{strong}</span>}{sub}</div>
    </div>,
    { ...size, fonts: [{ name: "Space Grotesk", data: sg, weight: 700 }, { name: "Space Grotesk", data: sgm, weight: 500 }, { name: "Silkscreen", data: silk, weight: 700 }] },
  );
}
