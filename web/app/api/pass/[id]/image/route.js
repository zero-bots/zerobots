// GET /api/pass/<id>/image -> the Human Pass NFT picture (1000x1000 PNG, K1 card): pass number and mint date from BNB Chain, nothing else.
// Both never change once minted, so the picture is cached for a year. Unknown ids get 404.
import { ImageResponse } from "next/og";
import { font, RobotSvg } from "../../../../../lib/og";
import { LogoSvg } from "../../../../../lib/logo";
import { configured, json } from "../../../../../lib/chain";
import { passTotal, passMintedAt, validPassId } from "../../../../../lib/passChain";
import { K1Card, K1_INK, K1_MUTE, K1_LIME } from "../../../../../lib/k1";

const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const day = (s) => { const d = new Date(s * 1000); return `${String(d.getUTCDate()).padStart(2, "0")} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!validPassId(id)) return json({ error: "unknown pass" }, 404);
  if (!configured()) return json({ error: "not configured" }, 503);
  const n = await passTotal().catch(() => null);
  if (n == null) return json({ error: "could not read BNB Chain, try again" }, 503);
  if (Number(id) > n) return json({ error: "unknown pass" }, 404);
  const [minted, sg, sgm] = await Promise.all([passMintedAt(id).catch(() => 0), font("SpaceGrotesk-Bold.ttf"), font("SpaceGrotesk-Medium.ttf")]);
  if (!minted) return json({ error: "could not read BNB Chain, try again" }, 503); // never cache a picture without its date
  const lab = { display: "flex", fontSize: 16, letterSpacing: 2.9, color: K1_MUTE, fontWeight: 500 };
  const val = { display: "flex", fontSize: 21, color: K1_INK, fontWeight: 500, marginTop: 8 };
  const img = new ImageResponse(
    <div style={{ display: "flex", width: 1000, height: 1000, alignItems: "center", justifyContent: "center", background: "#0A0C0F", fontFamily: "Space Grotesk" }}>
      <K1Card w={860} h={542}>
        <div style={{ display: "flex", position: "absolute", left: 46, top: 42 }}><LogoSvg height={46} /></div>
        <div style={{ display: "flex", position: "absolute", right: 46, top: 46, fontSize: 19, fontWeight: 700, letterSpacing: 2.3, color: K1_LIME, border: `1.5px solid ${K1_LIME}`, borderRadius: 99, padding: "7px 16px" }}>HUMAN PASS</div>
        <div style={{ display: "flex", position: "absolute", left: 46, top: 190, fontSize: 21, fontWeight: 500, letterSpacing: 4.2, color: K1_MUTE }}>PASS NO.</div>
        <div style={{ display: "flex", position: "absolute", left: 40, top: 214, fontSize: 150, fontWeight: 700, lineHeight: 1, letterSpacing: -3 }}><span style={{ color: K1_LIME }}>#</span><span style={{ color: K1_INK }}>{String(id).padStart(4, "0")}</span></div>
        <div style={{ display: "flex", position: "absolute", right: 70, top: 200, opacity: 0.12 }}><RobotSvg height={190} /></div>
        <div style={{ display: "flex", position: "absolute", left: 46, right: 46, bottom: 40, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}><div style={lab}>MINTED</div><div style={val}>{day(minted)}</div></div>
          <div style={{ display: "flex", flexDirection: "column" }}><div style={lab}>PROOF</div><div style={val}>Binance Agent ID</div></div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}><div style={lab}>TYPE</div><div style={val}>Soulbound</div></div>
        </div>
      </K1Card>
    </div>,
    { width: 1000, height: 1000, fonts: [{ name: "Space Grotesk", data: sg, weight: 700 }, { name: "Space Grotesk", data: sgm, weight: 500 }] },
  );
  img.headers.set("cache-control", "public, max-age=86400, s-maxage=31536000, immutable");
  img.headers.set("access-control-allow-origin", "*");
  return img;
}
