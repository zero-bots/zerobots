import { LogoSvg } from "../lib/logo";

// Site logo: one lockup everywhere (header, app sidebar, footer). height = full lockup height incl. the antenna.
export default function Logo({ height = 36, className = "zlogo" }) {
  return <LogoSvg height={height} className={className} style={{ display: "block", width: "auto", height }} />;
}
