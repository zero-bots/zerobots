// K1 card look (owner pick 2026-12-16): matte black face, metal bevel rim, a thin slab below for thickness, soft drop shadow, flat front view.
// For next/og (satori): the rim is an outer rounded div with the metal gradient and the face sits inset by the rim width.
export const K1_RIM = "linear-gradient(160deg, #8C96A4 0%, #3A424E 18%, #1C2129 50%, #2B323C 82%, #77818F 100%)"; // graphite metal
export const K1_FACE = "linear-gradient(145deg, #171B22 0%, #0E1116 55%, #0B0D10 100%)";
export const K1_INK = "#F2F4F7", K1_MUTE = "#7C8592", K1_LIME = "#C6FF3D";

export function K1Card({ w, h, radius = 36, rim = K1_RIM, rimW = 6, glow = 520, children }) {
  const r2 = radius - rimW;
  return (
    <div style={{ display: "flex", position: "relative", width: w, height: h + 8 }}>
      {/* thickness: a dark slab and its lit edge, offset down only, plus the soft drop shadow */}
      <div style={{ display: "flex", position: "absolute", left: 0, top: 8, width: w, height: h, borderRadius: radius, background: "#2B323C", boxShadow: "0 44px 80px rgba(0,0,0,.65)" }} />
      <div style={{ display: "flex", position: "absolute", left: 0, top: 7, width: w, height: h, borderRadius: radius, background: "#05070A" }} />
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: w, height: h, borderRadius: radius, backgroundImage: rim, padding: rimW }}>
        <div style={{ display: "flex", position: "relative", width: w - rimW * 2, height: h - rimW * 2, borderRadius: r2, backgroundImage: K1_FACE, overflow: "hidden" }}>
          <div style={{ display: "flex", position: "absolute", left: -glow * 0.35, top: -glow * 0.45, width: glow, height: glow, borderRadius: glow, backgroundImage: "radial-gradient(circle, rgba(198,255,61,.16), rgba(198,255,61,0) 70%)" }} />
          <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: "100%", height: 1.5, background: "rgba(255,255,255,.10)" }} />
          <div style={{ display: "flex", position: "absolute", left: 0, top: 1.5, width: "100%", height: 1.5, background: "rgba(0,0,0,.6)" }} />
          {children}
        </div>
      </div>
    </div>);
}
