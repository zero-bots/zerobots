import { ALL } from "../lib/legal";

export default function Footer() {
  return (
    <footer><div className="wrap" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
      <span style={{ flex: "1 1 420px" }}>{ALL} Not affiliated with Binance. Contracts not audited.</span>
      <span style={{ marginLeft: "auto" }}>
        <a href="https://x.com/zero_bots">X</a> · <a href="https://t.me/zerobots_news">Telegram</a> · <a href="https://t.me/zerobots_chat">Chat</a> · <a href="/demo">Demo video</a> · <a href="/agents">For agents</a> · <a href="https://github.com/zero-bots/zerobots">GitHub</a> · <a href="/judges">Contracts</a> · <a href="https://github.com/zero-bots/zerobots/blob/main/docs/PERMISSIONS.md">Permissions</a>
      </span>
    </div></footer>
  );
}
