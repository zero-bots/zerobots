import { ALL } from "../lib/legal";
import Logo from "./Logo";
import Social from "./Social";
import LangPicker from "./Lang";

export default function Footer() {
  return (
    <footer><div className="wrap" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
      <a href="/" aria-label="ZeroBots home" style={{ flex: "0 0 100%" }}><Logo className="flogo" /></a>
      <Social className="fsoc" size={20} />
      <LangPicker className="flp" up />
      <span style={{ flex: "1 1 420px" }}>{ALL} Not affiliated with Binance. Contracts not audited.</span>
      <span style={{ marginLeft: "auto" }}>
        <a href="/demo">Demo video</a> · <a href="/agents">For agents</a> · <a href="/create">Create campaign</a> · <a href="/contracts">Contracts</a> · <a href="/judges">For judges</a> · <a href="https://github.com/zero-bots/zerobots/blob/main/docs/PERMISSIONS.md">Permissions</a>
      </span>
    </div></footer>
  );
}
