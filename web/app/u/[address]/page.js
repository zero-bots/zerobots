// Public player page: /u/0x… shows the wallet's collectible card, live from BNB Chain (its social preview is the same card).
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAddress, isAddress } from "viem";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import ProfileCard from "../../../components/ProfileCard";
import CopyLink from "../../../components/CopyLink";
import SaveImage from "../../../components/SaveImage";
import { SITE, configured } from "../../../lib/chain";
import { getProfile } from "../../../lib/profile";
import { ALL } from "../../../lib/legal";

export const revalidate = 60;
// Build no pages ahead; each campaign page is cached on first visit and refreshed every `revalidate` seconds (ISR).
export async function generateStaticParams() { return []; }
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export async function generateMetadata({ params }) {
  const { address } = await params;
  if (!isAddress(address || "")) return {};
  const a = getAddress(address), img = `${SITE}/api/card?address=${a}`;
  const title = `${short(a)} · ZeroBots`, description = "HumanScore, streak and badges, read live from BNB Chain. One Agent ID, one player.";
  return { title, description, openGraph: { title, description, images: [{ url: img, width: 1200, height: 675 }] }, twitter: { card: "summary_large_image", title, description, images: [img] } };
}

export default async function Player({ params }) {
  const { address } = await params;
  if (!isAddress(address || "")) notFound();
  const a = getAddress(address), url = `${SITE}/u/${a}`;
  const p = configured() ? await getProfile(a).catch(() => null) : null;
  const text = p ? `${p.name || short(a)} on @zero_bots: HumanScore ${p.score}, ${p.points} points on BNB Chain. One Agent ID, one player.` : "My ZeroBots card on BNB Chain.";
  return (
    <>
      <Header />
      <div className="wrap" style={{ padding: "calc(clamp(104px,12vw,140px) + env(safe-area-inset-top)) 0 60px", display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center" }}>
        <p className="mute">Live from BNB Chain mainnet</p>
        {p ? <div style={{ width: "min(100%, 440px)", textAlign: "left" }}>
          <ProfileCard p={{ ...p, hasAgentId: p.isHuman, badgeCount: p.badges.length }}
            badges={p.badges.map((b) => <span key={b.id} title={b.name} style={{ display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: 10, background: b.color, color: "#000", font: "700 12px 'Space Grotesk'" }}>{b.mono}</span>)} />
        </div> : <img src={`/api/card?address=${a}`} alt={`ZeroBots card of ${short(a)}`} width="1200" height="675" style={{ width: "min(100%, 900px)", height: "auto", borderRadius: 24 }} />}
        {p?.xHuman && <p className="u-xh"><span aria-hidden="true">✓</span> Human-backed agent on xHuman</p>}
        <div className="u-acts">
          <a className="btn" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}>Share on X</a>
          <SaveImage src={`/api/card?address=${a}`}>Download image</SaveImage>
          <SaveImage src={`/api/card?address=${a}&f=story`} name="zerobots-story.png">Download story</SaveImage>
          <CopyLink url={url} />
        </div>
        <Link href="/app" className="dim" style={{ fontSize: 14, textDecoration: "underline", padding: "12px 8px", display: "inline-block" }}>Get your own card</Link>
        <p className="dim" style={{ fontSize: 12, maxWidth: 620 }}>{ALL}</p>
      </div>
      <Footer />
    </>
  );
}
