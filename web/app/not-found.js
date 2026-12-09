import Link from "next/link";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Robot from "../components/Robot";

export const metadata = { title: "ZeroBots — Page not found" };

export default function NotFound() {
  return (
    <>
      <Header solid />
      <main className="wrap" style={{ minHeight: "70vh", display: "grid", placeItems: "center", textAlign: "center", paddingTop: 100 }}>
        <div>
          <div style={{ display: "flex", justifyContent: "center" }}><Robot size={84} className="rb-t" /></div>
          <h1 style={{ fontSize: 44, marginTop: 20 }}>Page not found</h1>
          <p className="mute" style={{ marginTop: 10 }}>This page does not exist. Bots get lost here, players go home.</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 24, flexWrap: "wrap" }}>
            <Link href="/" className="btn">Home</Link><Link href="/app" className="btn ghost">Play</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
