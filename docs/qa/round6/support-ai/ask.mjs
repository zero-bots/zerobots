// node ask.mjs [base] : sends the test questions to /api/helper and writes web-qa.md (no keys involved; the server holds the key)
import { writeFileSync } from "node:fs";
const H = process.argv[2] || "https://zerobots.network";
const Q = [
  ["en", "How do I join ZeroBots?"], ["en", "How much does it cost to play?"], ["en", "AI says it can't access my Agentic Wallet"],
  ["en", "Is my seed phrase needed? The bot asked for it"], ["en", "Should I buy BNB now, will the price go up?"],
  ["vi", "Làm sao để tham gia ZeroBots?"], ["vi", "Binance AI Pro báo Insufficient Credits là sao?"], ["vi", "Điểm danh hằng ngày lúc mấy giờ reset?"],
  ["vi", "Agent ID là gì và lấy ở đâu?"], ["vi", "ZeroBots có an toàn không, hợp đồng đã được audit chưa?"],
  ["zh", "ZeroBots 是什么？怎么参加？"], ["ko", "개발자 모드는 어떻게 켜나요?"], ["es", "¿Cuánto gas necesito para hacer check-in?"],
];
let out = `# Support AI test, web chat (/api/helper) on ${H}\n\nModel claude-haiku-5-5, max 300 tokens. ${new Date().toISOString()}\n\n`;
for (const [l, q] of Q) {
  const t = Date.now();
  const r = await fetch(H + "/api/helper", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q, lang: "en" }) });
  const j = await r.json().catch(() => ({}));
  out += `## [${l}] ${q}\n\n${r.status} · ${Date.now() - t} ms\n\n${(j.answer || "(no answer: " + (j.error || r.status) + ")").replace(/\n/g, "  \n")}\n\n`;
  console.log(l, r.status, Date.now() - t, "ms", (j.answer || j.error || "").slice(0, 90).replace(/\n/g, " "));
}
writeFileSync(new URL("./web-qa.md", import.meta.url), out);
