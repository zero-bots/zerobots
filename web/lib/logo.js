// The one ZeroBots logo (solid-block version, brand kit 2026-12-07, owner pick C): pixel robot + block wordmark.
// Same rects as web/public/logo.svg, as inline SVG for next/og images (which cannot load /logo.svg).
import { LOGO_RECTS, LOGO_VIEWBOX } from "./logoWord";
const [, , VW, VH] = LOGO_VIEWBOX.split(" ").map(Number);
export const LOGO_RATIO = VW / VH;

export function LogoSvg({ height = 36, light = false, className, style }) {
  const ink = light ? "#0B0E11" : "#F2F4F7", lime = light ? "#4A7500" : "#C6FF3D";
  return (
    <svg width={Math.round(height * LOGO_RATIO)} height={height} viewBox={LOGO_VIEWBOX} role="img" aria-label="ZeroBots" className={className} style={style}>
      {LOGO_RECTS.map(([x, y, s, rx, l]) => <rect key={`${x}-${y}`} x={x} y={y} width={s} height={s} rx={rx} fill={l ? lime : ink} />)}
    </svg>
  );
}
