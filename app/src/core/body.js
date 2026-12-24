// A seated or standing lower body as an implicit solid, in centimetres.
// x is sideways (one half only, x >= 0), y is up from the crotch, z is forward from the middle of the waist.
// angle runs from 0 (standing) to 90 (sitting). The hip joint stays still, the thigh swings forward, the shank stays upright.
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

// Thigh (hip joint to knee) and shank (knee to ankle bone) from two things you can measure sitting down.
export function legs(d) {
  const front = Math.max(d.waistDepth / 2 * .9, d.buttockDepth * .42), back = Math.max(d.buttockDepth - front, d.waistDepth / 2 * .85), kneeR = Math.min(d.lowThigh / TAU, 6.5), jz = (front - back) / 2 + .3;
  const thigh = Math.max(20, d.buttockKnee - back - jz - kneeR), shank = Math.max(15, d.kneeHeight - kneeR - 7);
  return { front, back, kneeR, jz, thigh, shank, inseam: thigh + shank - d.hipJointUp };
}
export function makeBody(d) {
  const R = d.rise, yb = Math.min(d.buttockUp, R * .45), wa = d.waistBreadth / 2, wd = d.waistDepth / 2;
  const G = legs(d), { front, back } = G, L1 = G.thigh, L2 = G.shank;
  const rT = d.thigh / TAU * .97, rK = d.lowThigh / TAU, rC = d.calf / TAU, rA = d.ankle / TAU;
  const J = [Math.max(d.hipBreadth / 2 - rT * .97, rT * .62), d.hipJointUp, G.jz];
  const seat = J[1] - Math.min(d.thighClear * .56, rT * .92);
  const S = { angle: 0, t: 0, K: [0, 0, 0], A: [0, 0, 0], seat, J, L1, L2, R, front, back, rT, rK, rC, rA, d };
  const splay = Math.max(0, (d.hipBreadthSit - d.hipBreadth) / 2);
  S.pose = deg => { const a = deg * Math.PI / 180; S.angle = deg; S.t = Math.sin(a); S.seat = seat - Math.cos(a) * L1 * .98; S.jx = J[0] + splay * .6 * S.t; S.K = [S.jx, J[1] - Math.cos(a) * L1, J[2] + Math.sin(a) * L1]; S.A = [S.jx, S.K[1] - L2, S.K[2]]; return S; };
  const cone = (px, py, pz, ax, ay, az, bx, by, bz, ra, rb) => { const ux = bx - ax, uy = by - ay, uz = bz - az, h = Math.min(1, Math.max(0, ((px - ax) * ux + (py - ay) * uy + (pz - az) * uz) / (ux * ux + uy * uy + uz * uz))); const x = px - ax - h * ux, y = py - ay - h * uy, z = pz - az - h * uz; return Math.sqrt(x * x + y * y + z * z) - (ra + (rb - ra) * h); };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const fit = { a: 1, h: 1, w: 1 }; S.fit = fit;
  const hipA0 = d.hipBreadth / 2, hipA1 = d.hipBreadthSit / 2;
  S.pelvis = (x, y, z) => {
    const u = smooth(yb, R, y), hipA = mix(hipA0, hipA1, S.t); let a = mix(hipA, wa, u) * fit.a, f = mix(front * fit.h, wd * fit.w, u), b = mix(back * fit.h, wd * fit.w, smooth(yb + 1, R - 2, y));
    if (y > R) { const g = 1 + (y - R) * .006; a *= g; f *= g; b *= g; }
    const low = Math.min(0, yb - 3); if (y < yb) { const q = Math.max(.05, Math.sqrt(Math.max(0, 1 - ((yb - y) / (yb - low)) ** 2))); a *= q; f *= q; b *= q; }
    const c = z > 0 ? f : b, r = Math.pow(Math.pow(Math.abs(x) / a, 2.3) + Math.pow(Math.abs(z) / c, 2.3), 1 / 2.3), cap = low - y;
    const e = (r - 1) * Math.min(a, c) ; return Math.max(e, cap);
  };
  S.sdf = (x, y, z) => {
    const { jx, K, A } = S; let v = S.pelvis(x, y, z);
    v = smin(v, Math.max(cone(x, y, z, jx, J[1], J[2], K[0], K[1], K[2], rT, rK), .4 - x), 3);
    const m = K[1] - L2 * .3; let w = cone(x, y, z, K[0], K[1], K[2], K[0], m, K[2] - 1, rK * .97, rC); w = Math.min(w, cone(x, y, z, K[0], m, K[2] - 1, A[0], A[1], A[2], rC, rA));
    v = smin(v, w, 2); const s = S.seat + .5; return S.t > .5 ? Math.max(v, z < K[2] - 10 ? s - y : -99) : v;
  };
  S.pose(0); // breadth and depth alone miss the tape by a few percent, so nudge the depths until both girths agree
  const F = [0, 0, 1], X = [1, 0, 0]; for (let i = 0; i < 4; i++) { fit.w *= 1 + 1.7 * (d.waist / (2 * length(ring(S, [0, R, 0], F, X, 0, Math.PI, 40))) - 1); fit.h *= 1 + 1.7 * (d.hip / (2 * length(ring(S, [0, yb, 0], F, X, 0, Math.PI, 40))) - 1); fit.w = Math.min(1.35, Math.max(.75, fit.w)); fit.h = Math.min(1.35, Math.max(.75, fit.h)); }
  return S;
}
// Length of a loop or path around the solid in a plane, found by marching rays from a centre point.
export function ring(body, c, u, v, a0 = 0, a1 = TAU, n = 90) {
  const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, dx = u[0] * Math.cos(a) + v[0] * Math.sin(a), dy = u[1] * Math.cos(a) + v[1] * Math.sin(a), dz = u[2] * Math.cos(a) + v[2] * Math.sin(a); let lo = 0, hi = 45; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; body.sdf(c[0] + dx * m, c[1] + dy * m, c[2] + dz * m) < 0 ? lo = m : hi = m; } pts.push([c[0] + dx * lo, c[1] + dy * lo, c[2] + dz * lo]); } return pts;
}
export const length = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); return s; };
