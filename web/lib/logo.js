// The one ZeroBots lockup: pixel robot (components/Robot.js) + block wordmark of docs/assets/logo-dark.svg.
// Two knobs: ICON_SCALE (robot size vs the wordmark) and GAP (space between them, in wordmark units).
// The wordmark is centred on the robot body (rows 10-89), not on the antenna. Plain SVG so next/og images can draw it too.
// Owner candidates: A = 1.1 / 30 (robot cells ~ wordmark cells), C = 1.5 / 34.
import { WORD } from "./logoWord";
const RW = [[30,10],[20,20],[30,20],[40,20],[10,30],[50,30],[0,40],[10,40],[50,40],[60,40],[0,50],[10,50],[50,50],[60,50],[10,60],[50,60],[10,70],[50,70],[20,80],[30,80],[40,80]];
const RL = [[30,0],[40,40],[30,50],[20,60]];
export const ICON_SCALE = 1.1, GAP = 30;
const WX0 = Math.min(...WORD.map((w) => w[0])), WX1 = Math.max(...WORD.map((w) => w[0] + w[2]));
const WY0 = Math.min(...WORD.map((w) => w[1])), WY1 = Math.max(...WORD.map((w) => w[1] + w[2]));
export function lockup(scale = ICON_SCALE, gap = GAP) {
  const tx = 69 * scale + gap - WX0, ty = 49.5 * scale - (WY0 + WY1) / 2; // body centre of the robot = 49.5 units
  const w = 69 * scale + gap + (WX1 - WX0), h = Math.max(89 * scale, WY1 + ty);
  return { scale, tx, ty, w, h };
}
export const LOGO_RATIO = lockup().w / lockup().h;
export function LogoSvg({ height = 36, light = false, className, style, scale, gap }) {
  const L = lockup(scale, gap);
  const ink = light ? "#0B0D10" : "#F2F4F7", lime = "#C6FF3D";
  return (
    <svg width={Math.round((height * L.w) / L.h)} height={height} viewBox={`0 0 ${L.w} ${L.h}`} role="img" aria-label="ZeroBots" className={className} style={style}>
      <g transform={`scale(${L.scale})`}>
        {RW.map(([x, y]) => <rect key={`w${x}-${y}`} x={x} y={y} width="9" height="9" rx="1.5" fill={ink} />)}
        {RL.map(([x, y]) => <rect key={`l${x}-${y}`} x={x} y={y} width="9" height="9" rx="1.5" fill={lime} />)}
      </g>
      <g transform={`translate(${L.tx},${L.ty})`}>
        {WORD.map(([x, y, s, l]) => <rect key={`t${x}-${y}`} x={x} y={y} width={s} height={s} fill={l ? lime : ink} />)}
      </g>
    </svg>
  );
}
