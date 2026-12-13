import { LOGO_RATIO } from "../lib/logo";
import { WORD_CENTRE } from "../lib/logoWord";

// Site logo: the brand-kit file itself (public/logo/zerobots-logo_dark.svg = LOGO-CHINH-THUC zerobots-logo_nen-toi.svg), fixed height, width from its ratio.
// 26.7px = 3 px per robot pixel (crisp dots); phones use 22.25 (2.5 px, 5 device px at 2x). Shifted up so the wordmark (not the antenna) sits on the centre line of the nav text and buttons, like keeperwallet.com.
export default function Logo({ height = 26.7, className = "zlogo", light = false }) {
  const shift = ((0.5 - WORD_CENTRE) * height).toFixed(1);
  const img = (src, k, alt) => <img src={src} alt={alt} width={Math.round(height * LOGO_RATIO)} height={height} className={`${className} ${k}`} style={{ width: "auto", height, transform: `translateY(${shift}px)` }} />;
  if (light) return img("/logo/zerobots-logo_light.svg", "lg-any", "ZeroBots");
  return <>{img("/logo/zerobots-logo_dark.svg", "lg-d", "ZeroBots")}{img("/logo/zerobots-logo_light.svg", "lg-l", "")}</>; // CSS shows the one that fits the theme
}
