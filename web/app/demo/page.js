import Link from "next/link";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import StepVideo from "../../components/StepVideo";

// Short phone recordings of the live demo wallet (read-only), 12 s each. Recorded with Playwright recordVideo at 390x844 (dark), remuxed with ffmpeg -c copy; MP4 copies (H.264, for iPhone Safari) made with Chrome's MediaRecorder.
const STEPS = [
  ["1-home", "Your score and daily check-in", "HumanScore, streak and the one-tap check-in."],
  ["2-quests", "Quests", "Tasks checked on BNB Chain, then a soulbound badge."],
  ["3-create", "Create a campaign", "Pick a goal, add tasks, send from your own wallet."],
];

export const metadata = {
  title: "Demo video · ZeroBots",
  description: "One minute: Agent ID gate, Human Pass, daily check-in, ecosystem quests verified on BNB Chain, HumanScore.",
  openGraph: { images: [{ url: "/demo-poster.jpg?v=9", width: 1920, height: 1080 }] },
};

export default function Demo() {
  return (
    <>
      <Header />
      <div className="wrap" style={{ padding: "clamp(104px,12vw,140px) 0 64px", display: "flex", flexDirection: "column", alignItems: "center", gap: 20, textAlign: "center" }}>
        <h1 className="sh" style={{ fontSize: "clamp(32px,5vw,56px)" }}>See ZeroBots in <span style={{ color: "var(--lime)" }}>1 minute</span></h1>
        <p className="mute" style={{ maxWidth: "36em", marginTop: -6 }}>Agent ID gate, Human Pass, daily check-in, ecosystem quests checked on BNB Chain, and a HumanScore any app can read.</p>
        <video src="/demo.mp4?v=9" poster="/demo-poster.jpg?v=9" controls playsInline preload="none" width="1920" height="1080"
          style={{ width: "min(100%, 1000px)", height: "auto", borderRadius: 22, border: "1px solid #232A34", boxShadow: "0 30px 80px #000", background: "#000" }} />
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Link href="/app?demo=1" className="btn w">Try the live demo</Link>
          <Link href="/app" className="btn ghost">Play with my wallet</Link>
        </div>
        <p className="dim" style={{ fontSize: 13 }}>The live demo opens a real mainnet wallet in read-only mode. Nothing is signed.</p>
        <h2 className="sh" id="steps" style={{ fontSize: "clamp(24px,3.4vw,36px)", marginTop: 28 }}>Step by step, on a phone</h2>
        <div className="steps-v">{STEPS.map(([f, t, d], i) => (
          <figure key={f}>
            <StepVideo f={f} />
            <figcaption><b>{i + 1}. {t}</b><span className="dim">{d}</span></figcaption>
          </figure>))}
        </div>
      </div>
      <Footer />
    </>
  );
}
