// Aspect ratio: longest edge / shortest altitude, normalised so equilateral = 1.
export function triangleMetrics(a, b, c) {
  const sub = (p, q) => p.map((v, i) => v - q[i]);
  const dot = (p, q) => p.reduce((s, v, i) => s + v * q[i], 0);
  const cross = (p, q) => [p[1]*q[2]-p[2]*q[1], p[2]*q[0]-p[0]*q[2], p[0]*q[1]-p[1]*q[0]];
  const ab = sub(b,a), ac = sub(c,a), bc = sub(c,b);
  const twiceArea = Math.hypot(...cross(ab,ac));
  const longest2 = Math.max(dot(ab,ab),dot(ac,ac),dot(bc,bc));
  if (twiceArea === 0) return [0, Infinity, 0];
  const angles = [
    Math.atan2(twiceArea,dot(ab,ac)),
    Math.atan2(twiceArea,-dot(ab,bc)),
    Math.atan2(twiceArea,dot(ac,bc))
  ];
  return [twiceArea / 2, Math.sqrt(3) * longest2 / (2 * twiceArea), Math.min(...angles) * 180 / Math.PI];
}
