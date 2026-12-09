import { ALL } from "../lib/legal";
import Logo from "./Logo";
import Social, { SOCIAL } from "./Social";
import LangPicker from "./Lang";
import ThemeToggle from "./ThemeToggle";
import FootCols from "./FootCols";
import { NAV } from "../lib/nav";

const GH = "https://github.com/zero-bots/zerobots";
const COLS = [
  ...NAV.map(([g, links]) => [g, [...links.map(([h, t]) => [h, t]), ...(g === "For developers & AI" ? [["/openapi.json", "API (OpenAPI)"], [GH, "GitHub"], [`${GH}/blob/main/docs/PERMISSIONS.md`, "Permissions"]] : [])]]),
  ["Community", SOCIAL.map((s) => [s.href, { x: "X", tg: "Telegram channel", chat: "Telegram chat", yt: "YouTube", dc: "Discord", gh: "GitHub" }[s.k]])],
];

// 5 link columns (every page, from lib/nav.js) + brand block (logo, tagline, language, theme). Columns fold into accordions on phones (FootCols).
export default function Footer() {
  return (
    <footer className="ft"><div className="wrap">
      <div className="ft-top">
        <div className="ft-brand">
          <a href="/" className="flogo-a" aria-label="ZeroBots home"><Logo className="flogo" /></a>
          <p className="mute">Quests only real people can finish. One Binance Agent ID, one player.</p>
          <Social className="fsoc" size={18} />
          <div className="ft-ctl"><LangPicker className="flp" up /><ThemeToggle icon /></div>
        </div>
        <FootCols cols={COLS} />
      </div>
      <div className="ft-bot">
        <p className="dim">{ALL} Not affiliated with Binance. Contracts not audited.</p>
        <p className="dim">© 2026 ZeroBots · Built for Binance Agent ID</p>
      </div>
    </div></footer>
  );
}
