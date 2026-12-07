import { LOGO_RATIO } from "../lib/logo";
import { WORD_CENTRE } from "../lib/logoWord";

// Site logo: the brand-kit file itself (public/logo.svg = brand/logo/zerobots-logo_on-dark.svg), fixed height, width from its ratio.
// Shifted up so the wordmark (not the antenna) sits on the centre line of the nav text and buttons, like keeperwallet.com.
export default function Logo({ height = 23, className = "zlogo", light = false }) {
  const shift = ((0.5 - WORD_CENTRE) * height).toFixed(1);
  const img = (src, k, alt) => <img src={src} alt={alt} width={Math.round(height * LOGO_RATIO)} height={height} className={`${className} ${k}`} style={{ width: "auto", height, transform: `translateY(${shift}px)` }} />;
  if (light) return img("/logo-light.svg", "lg-any", "ZeroBots");
  return <>{img("/logo.svg", "lg-d", "ZeroBots")}{img("/logo-light.svg", "lg-l", "")}</>; // CSS shows the one that fits the theme
}
