// Petal shapes. Each petal is a curved surface; "open" runs from 0 (bud) to 1 (full bloom).
// count, length, half width, then [base angle, curl] in degrees when closed and when open
const LAYERS = [
  [7, 2.3, 1.15, [35, 80], [-8, 55]],
  [7, 2.1, 1.05, [45, 70], [14, 62]],
  [6, 1.8, 0.9,  [55, 60], [36, 60]],
  [6, 1.45, 0.72, [65, 50], [55, 62]],
  [5, 1.1, 0.55, [74, 42], [68, 60]],
  [4, 0.8, 0.4,  [80, 35], [76, 55]]
];
const SEG = 16;

function shapePetal(geo, layer, k, angle, open) {
  const [, len, width, closed, opened] = LAYERS[layer];
  const t = THREE.MathUtils.clamp(open * 1.75 - layer * 0.15, 0, 1);
  const o = t * t * (3 - 2 * t); // outer layers open first
  const rad = THREE.MathUtils.degToRad;
  const a = rad(THREE.MathUtils.lerp(closed[0], opened[0], o));
  const c = rad(THREE.MathUtils.lerp(closed[1], opened[1], o));
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const v = uv.getX(i) * 2 - 1, u = uv.getY(i), phi = a + c * u;
    const half = width * (u < 0.65 ? Math.pow(Math.sin(u / 0.65 * Math.PI / 2), 0.7)
      : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.65) / 0.37, 2)))) + 0.04;
    const lift = 0.45 * half * v * v                        // cupped sides
      + u * u * u * (0.09 * Math.sin(v * 8 + k) + 0.05 * Math.sin(v * 17 + k * 3)); // ruffles
    const r = 0.1 + len * (Math.sin(phi) - Math.sin(a)) / c - Math.sin(phi) * lift;
    const y = len * (Math.cos(a) - Math.cos(phi)) / c + Math.cos(phi) * lift;
    const side = v * half * (0.85 + 0.15 * o);
    pos.setXYZ(i, Math.cos(angle) * r - Math.sin(angle) * side, y,
                  Math.sin(angle) * r + Math.cos(angle) * side);
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}
