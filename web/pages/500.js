// Next serves this static page when a cached page (like /c/[id]) fails on its first render; app/**/error.js is not used there.
// Styles are inline because the app layout is not loaded.
const btn = { font: "inherit", fontWeight: 700, minHeight: 48, padding: "0 24px", borderRadius: 999, border: "1px solid #C6FF3D", display: "inline-flex", alignItems: "center", textDecoration: "none", cursor: "pointer" };
export default function ServerError() {
  return (
    <main style={{ position: "fixed", inset: 0, overflow: "auto", display: "grid", placeItems: "center", textAlign: "center", padding: 24, background: "#07090B", color: "#F4F7F2", fontFamily: "system-ui, sans-serif" }}>
      <div>
        <h1 style={{ fontSize: 30, margin: 0 }}>This page could not load</h1>
        <p style={{ color: "#A6AEB8", margin: "12px 0 24px" }}>BNB Chain may be busy. Try again in a moment.</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" style={{ ...btn, background: "#C6FF3D", color: "#000" }} onClick={() => window.location.reload()}>Try again</button>
          <a href="/" style={{ ...btn, background: "transparent", color: "#F4F7F2" }}>Home</a>
        </div>
      </div>
    </main>
  );
}
