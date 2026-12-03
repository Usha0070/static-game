/** Simple 2D colliders (circles and boxes) on the ground plane. */
// ---------- colliders
export const circ = [],
  boxes = [],
  solids = [];
export const addBox = (cx, cz, w, d) => boxes.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 });
export function collide(p, r) {
  for (const c of circ) {
    const dx = p.x - c.x,
      dz = p.z - c.z,
      rr = r + c.r,
      d2 = dx * dx + dz * dz;
    if (d2 < rr * rr && d2 > 1e-6) {
      const d = Math.sqrt(d2),
        k = (rr - d) / d;
      p.x += dx * k;
      p.z += dz * k;
    }
  }
  for (const b of boxes) {
    if (p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r) {
      const l = p.x - (b.x0 - r),
        rt = b.x1 + r - p.x,
        t = p.z - (b.z0 - r),
        bt = b.z1 + r - p.z,
        m = Math.min(l, rt, t, bt);
      if (m === l) p.x = b.x0 - r;
      else if (m === rt) p.x = b.x1 + r;
      else if (m === t) p.z = b.z0 - r;
      else p.z = b.z1 + r;
    }
  }
}
