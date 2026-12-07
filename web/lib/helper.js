// ZeroBots Helper: the common problems and their fixes. English is the source; the page translator shows them in
// the site language. `kw` are lower-case words matched against what the user typed (or the text read from a screenshot).
export const FAQ = [
  { id: "wrongchat", q: "AI says it can't access my Agentic Wallet",
    kw: ["can't access", "cannot access", "don't have access", "no access", "agentic wallet", "not able to", "unable to access", "không thể truy cập", "无法访问"],
    steps: ["You are in the regular Binance AI chat. It cannot use your wallet.", "Open Binance AI Pro instead (Binance app → AI Pro), then paste the same message there.", "AI Pro must be linked to your Agentic Wallet."],
    links: [["/app", "Open the app"]] },
  { id: "stopped", q: "AI stopped after the preview",
    kw: ["preview", "stopped", "nothing happened", "waiting", "execute step", "yes/no", "dừng"],
    steps: ["That is on purpose: the AI shows you the preview and asks before it sends anything.", "Check the preview (value 0, no approvals), then reply: yes", "Do this once per step."],
    links: [] },
  { id: "gas", q: "Not enough BNB for gas",
    kw: ["insufficient", "gas", "not enough", "balance", "bnb", "funds", "thiếu", "phí"],
    steps: ["Every step costs a tiny bit of BNB for gas (about 0.00002 BNB).", "Send a little BNB (0.001 BNB is plenty) on BNB Chain to your Agentic Wallet address.", "Then copy the message again. The Daily Hub shows how much you need."],
    links: [["/app?hub=1", "Open Daily Hub"]] },
  { id: "devmode", q: "Developer Mode is off",
    kw: ["developer mode", "devmode", "dev mode", "contract-call", "not enabled", "chế độ nhà phát triển"],
    steps: ["Contract calls from the Agentic Wallet need Developer Mode.", "Binance app → Agentic Wallet → Settings → Developer Mode → turn it on.", "Go back to AI Pro and say: try again."],
    links: [] },
  { id: "revert", q: "Execution reverted / requirement not met",
    kw: ["revert", "reverted", "requirement", "not met", "execution", "failed", "error", "streak", "lỗi"],
    steps: ["The contract said no. The AI should show the reason.", "Common reasons: already done today, a task you have not finished yet (like a streak), or no Human Pass yet.", "Open the app: it shows which steps are ready right now."],
    links: [["/app", "Open the app"], ["/agents#errors", "All error reasons"]] },
  { id: "copy", q: "Copy button not working",
    kw: ["copy", "clipboard", "sao chép", "复制"],
    steps: ["Some browsers block copying.", "Tap Show message, long-press the text and choose Copy.", "Or open the site in Safari or Chrome instead of an in-app browser."],
    links: [] },
  { id: "signin", q: "Can't sign in",
    kw: ["sign in", "signin", "login", "log in", "đăng nhập", "登录"],
    steps: ["Easiest: Sign in with my AI. Copy the message, paste it in Binance AI Pro, and paste the link it gives back.", "Or scan a screenshot of your wallet's Receive QR code.", "Or paste your wallet address (view-only)."],
    links: [["/app", "Sign in"]] },
  { id: "address", q: "Can't find my wallet address",
    kw: ["address", "0x", "where is my", "find my", "địa chỉ", "地址"],
    steps: ["Binance app → Agentic Wallet → Receive.", "Copy the address that starts with 0x (BNB Chain).", "Or ask Binance AI Pro: What is my Agentic Wallet address?"],
    links: [] },
  { id: "iphone", q: "iPhone Home Screen app shows the website",
    kw: ["iphone", "home screen", "add to home", "safari", "pwa", "màn hình chính"],
    steps: ["Delete the old ZeroBots icon.", "In Safari open zerobots.network/app (this exact page).", "Tap Share → Add to Home Screen. The icon now opens straight into the app."],
    links: [["/app", "Open /app"]] },
  { id: "setup", q: "Partner app needs a setup first",
    kw: ["miner", "no miner", "nft first", "deepshard", "needs", "setup", "register"],
    steps: ["Some partner apps need a one-time step first. DeepShard needs its free miner NFT.", "Open the app's site from the Daily Hub (Site ↗) and do that step once.", "Partner apps are run by other teams, not ZeroBots."],
    links: [["/daily-hub.json", "Partner checks"]] },
  { id: "claimed", q: "Already claimed today",
    kw: ["already", "claimed", "today", "cooldown", "checked in", "hari ini", "đã"],
    steps: ["You already did this one today. Nothing is wrong.", "Daily check-ins reset at 00:00 UTC (some apps after 24 hours).", "The Daily Hub marks these Done today ✓ and leaves them out."],
    links: [] },
];

// Best 1-3 matches for free text: count keyword hits, longer keywords weigh more.
export function match(text) {
  const t = ` ${String(text || "").toLowerCase()} `;
  return FAQ.map((f) => ({ f, s: f.kw.reduce((n, k) => n + (t.includes(k) ? k.length : 0), 0) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3).map((x) => x.f);
}
