// The one ZeroBots logo (final, owner pick 2026-12-13): pixel robot + thin pixel wordmark.
// Same rects as web/public/logo/zerobots-logo_dark.svg, as inline SVG for next/og images (which cannot load /logo/zerobots-logo_dark.svg).
import { LOGO_RECTS, LOGO_VIEWBOX } from "./logoWord";
const [, , VW, VH] = LOGO_VIEWBOX.split(" ").map(Number);
export const LOGO_RATIO = VW / VH;

export function LogoSvg({ height = 36, light = false, className, style }) {
  const ink = light ? "#0B0E11" : "#F2F4F7", lime = light ? "#6FA300" : "#C6FF3D"; // brand kit nen-sang / nen-toi
  return (
    <svg width={Math.round(height * LOGO_RATIO)} height={height} viewBox={LOGO_VIEWBOX} role="img" aria-label="ZeroBots" className={className} style={style}>
      {LOGO_RECTS.map(([x, y, w, h, rx, l]) => <rect key={`${x}-${y}-${w}`} x={x} y={y} width={w} height={h} rx={rx || undefined} fill={l ? lime : ink} />)}
    </svg>
  );
}
