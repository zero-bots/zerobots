import { LOGO_RATIO } from "../lib/logo";

// Site logo: the brand-kit file itself (public/logo.svg = brand/logo/zerobots-logo-dots_on-dark.svg), fixed height, width from its ratio.
export default function Logo({ height = 34, className = "zlogo", light = false }) {
  return <img src={light ? "/logo-light.svg" : "/logo.svg"} alt="ZeroBots" width={Math.round(height * LOGO_RATIO)} height={height} className={className} style={{ display: "block", width: "auto", height }} />;
}
