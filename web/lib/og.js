// Shared pixel robot for generated images (next/og): same pixels as components/Robot.js.
const W = [[30,10],[20,20],[30,20],[40,20],[10,30],[50,30],[0,40],[10,40],[50,40],[60,40],[0,50],[10,50],[50,50],[60,50],[10,60],[50,60],[10,70],[50,70],[20,80],[30,80],[40,80]];
const L = [[30,0],[40,40],[30,50],[20,60]];
export function RobotSvg({ height }) {
  return (
    <svg width={(height * 69) / 89} height={height} viewBox="0 0 69 89">
      {W.map(([x, y]) => <rect key={`w${x}-${y}`} x={x} y={y} width="9" height="9" rx="1.5" fill="#F2F4F7" />)}
      {L.map(([x, y]) => <rect key={`l${x}-${y}`} x={x} y={y} width="9" height="9" rx="1.5" fill="#C6FF3D" />)}
    </svg>
  );
}
export const GRID = "linear-gradient(#ffffff0d 1px, transparent 1px), linear-gradient(90deg, #ffffff0d 1px, transparent 1px)";
