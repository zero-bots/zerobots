export default function Robot({ size = 24, className, style }) {
  const W = [[30,10],[20,20],[30,20],[40,20],[10,30],[50,30],[0,40],[10,40],[50,40],[60,40],[0,50],[10,50],[50,50],[60,50],[10,60],[50,60],[10,70],[50,70],[20,80],[30,80],[40,80]];
  const L = [[30,0],[40,40],[30,50],[20,60]];
  return (
    <svg width={size * 69 / 89} height={size} viewBox="0 0 69 89" aria-hidden="true" className={className} style={style}>
      {W.map(([x, y]) => <rect key={"w" + x + "-" + y} x={x} y={y} width="9" height="9" rx="1.5" fill="#F2F4F7" className="rb-w" />)}
      {L.map(([x, y]) => <rect key={"l" + x + "-" + y} x={x} y={y} width="9" height="9" rx="1.5" fill="#C6FF3D" className="rb-l" />)}
    </svg>
  );
}
