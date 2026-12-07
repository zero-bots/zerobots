import Link from "next/link";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

export const metadata = {
  title: "ZeroBots demo (83 s)",
  description: "One minute: Agent ID gate, Human Pass, daily check-in, partner quests verified on BNB Chain, HumanScore.",
  openGraph: { images: [{ url: "/demo-poster.jpg?v=5", width: 1920, height: 1080 }] },
};

export default function Demo() {
  return (
    <>
      <Header />
      <div className="wrap" style={{ padding: "clamp(104px,12vw,140px) 0 64px", display: "flex", flexDirection: "column", alignItems: "center", gap: 20, textAlign: "center" }}>
        <h1 className="sh" style={{ fontSize: "clamp(32px,5vw,56px)" }}>See ZeroBots in <span style={{ color: "var(--lime)" }}>83 seconds</span></h1>
        <p className="mute" style={{ maxWidth: "36em", marginTop: -6 }}>Agent ID gate, Human Pass, daily check-in, partner quests checked on BNB Chain, and a HumanScore any app can read.</p>
        <video src="/demo.mp4?v=5" poster="/demo-poster.jpg?v=5" controls playsInline preload="metadata" width="1920" height="1080"
          style={{ width: "min(100%, 1000px)", height: "auto", borderRadius: 22, border: "1px solid #232A34", boxShadow: "0 30px 80px #000", background: "#000" }} />
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Link href="/app?demo=1" className="btn w">Try the live demo</Link>
          <Link href="/app" className="btn ghost">Play with my wallet</Link>
        </div>
        <p className="dim" style={{ fontSize: 13 }}>The live demo opens a real mainnet wallet in read-only mode. Nothing is signed.</p>
      </div>
      <Footer />
    </>
  );
}
