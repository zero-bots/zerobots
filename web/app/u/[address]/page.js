// Public player page: /u/0x… shows the wallet's share card (also its social preview image).
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAddress, isAddress } from "viem";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import { SITE } from "../../../lib/chain";
import { ALL } from "../../../lib/legal";

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export async function generateMetadata({ params }) {
  const { address } = await params;
  if (!isAddress(address || "")) return {};
  const a = getAddress(address), img = `${SITE}/api/card?address=${a}`;
  const title = `${short(a)} on ZeroBots`, description = "HumanScore, streak and badges, read live from BNB Chain. One Agent ID, one player.";
  return { title, description, openGraph: { title, description, images: [{ url: img, width: 1200, height: 675 }] }, twitter: { card: "summary_large_image", title, description, images: [img] } };
}

export default async function Player({ params }) {
  const { address } = await params;
  if (!isAddress(address || "")) notFound();
  const a = getAddress(address);
  return (
    <>
      <Header />
      <div className="wrap" style={{ padding: "clamp(104px,12vw,140px) 0 60px", display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center" }}>
        <h1 className="sh" style={{ fontSize: "clamp(30px,5vw,52px)" }}>{short(a)}</h1>
        <p className="mute" style={{ marginTop: -10 }}>Live from BNB Chain mainnet</p>
        <img src={`/api/card?address=${a}`} alt={`ZeroBots card of ${short(a)}: HumanScore, streak, points and badges`} width="1200" height="675"
          style={{ width: "min(100%, 900px)", height: "auto", borderRadius: 24, border: "1px solid #232A34", boxShadow: "0 30px 80px #000" }} />
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Link href="/app?connect=1" className="btn w">Get your own card</Link>
          <Link href={`/app?address=${a}`} className="btn ghost">Open in the app</Link>
        </div>
        <p className="dim" style={{ fontSize: 12, maxWidth: 620 }}>{ALL}</p>
      </div>
      <Footer />
    </>
  );
}
