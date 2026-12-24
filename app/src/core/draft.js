// Drafts the front and back trouser panels, in centimetres. Each panel is a stack of rows running from the side seam to the inner edge
// (inseam below the crotch, crotch curve and centre seam above). y = 0 is the crotch line, up is towards the waist, x = 0 is the side seam at the hip.
import { smooth, legs } from './body.js';
export const ROWS_LEG = 26, ROWS_TOP = 15;
const mix = (a, b, t) => a + (b - a) * t, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const pathLength = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i], p[i - 1]); return s; };
export function resample(p, n, warp = t => t) { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + dist(p[i], p[i - 1])); const T = L.at(-1), out = []; let k = 1; for (let i = 0; i <= n; i++) { const s = warp(i / n) * T; while (k < p.length - 1 && L[k] < s) k++; const f = (s - L[k - 1]) / (L[k] - L[k - 1] || 1); out.push([mix(p[k - 1][0], p[k][0], f), mix(p[k - 1][1], p[k][1], f)]); } return out; }

export const EASE = { close: 4, regular: 8, roomy: 14 }, LEG = { tapered: .84, straight: .97, wide: 1.2 };
// cut: { back, front, leg } = angle opened at the back, angle closed at the front (radians), and extra leg length (cm). All zero is a shop cut.
export function draft(d, { ease = 'regular', leg = 'straight', cut = null, inseam = null } = {}) {
  const c = cut || { back: 0, front: 0, leg: 0 }, H = d.hip * (cut ? 1.03 : 1) + (EASE[ease] ?? ease), D = d.rise + 1.5, hipY = Math.max(4, Math.min(D * .42, 11));
  const wF = H / 4 - 1, wB = H / 4 + 1, eF = H / 20; let eB = H / 9; eB += Math.max(0, d.thigh * 1.02 + 5 - (wF + wB + eF + eB));
  const kneeG = Math.max(d.lowThigh * 1.04 + 6, d.calf + 6, 34) * (leg === 'wide' ? 1.12 : 1), hemG = Math.max(kneeG * LEG[leg], d.ankle + 11, 33);
  const G = legs(d), L = (inseam ?? Math.max(25, G.inseam + 2)) + c.leg, kneeY = -Math.max(15, Math.min(G.thigh - d.hipJointUp, L - 8)), P = {};
  const build = (w, e, dk, up, inTop, bend) => {
    const crease = (w + e) / 2, kG = kneeG / 2 + dk, hG = hemG / 2 + dk, body = w + e;
    const side0 = y => y >= 0 ? 1.1 * smooth(hipY, D, y) : y > kneeY ? mix(crease - kG / 2, 0, smooth(0, 1, 1 - y / kneeY) * .55 + (1 - y / kneeY) * .45) : mix(crease - hG / 2, crease - kG / 2, (y + L) / (kneeY + L));
    const leg = drop => { const inner = [], side = []; for (let i = 0; i <= ROWS_LEG; i++) { const y = -L * (1 - i / ROWS_LEG); side.push([side0(y), y]); const yi = y - drop * smooth(kneeY, 0, y), t = 1 - y / kneeY; inner.push([y > kneeY ? mix(crease + kG / 2, body, .35 * t + .65 * t ** 3) : mix(crease + hG / 2, crease + kG / 2, (y + L) / (kneeY + L)), yi]); } return { inner, side }; };
    const crotch = drop => { const p = [], n = 40, top = hipY; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([w + e * (1 - Math.sin(a) ** .86), -drop + (top + drop) * (1 - Math.cos(a) ** .86)]); } p.push([w - inTop, D + up]); return p; };
    return { w, e, bend, leg, crotch, side0, up, inTop };
  };
  // a standing pair should already reach right round: waist to waist through the crotch equals the body plus 2 cm of ease
  let f, b, k0 = .5, k1 = 2.6; const loop = (d.crotchLoop || 0) + 2; for (let i = 0; i < 22; i++) { const k = d.crotchLoop ? (k0 + k1) / 2 : 1; f = build(wF, eF * k, -1, 0, .6, -c.front); b = build(wB, eB * k, 1, 2.2, 3, c.back); pathLength(f.crotch(0)) + pathLength(b.crotch(.6)) < loop ? k0 = k : k1 = k; }
  // lower the back crotch point until both inseams are the same length
  const FL = f.leg(0), want = pathLength(FL.inner); let lo = -1, hi = 5; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; pathLength(b.leg(m).inner) > want ? lo = m : hi = m; } const drop = (lo + hi) / 2;
  const panel = (q, drop) => {
    const { inner, side } = q.leg(drop), cr = resample(q.crotch(drop), ROWS_TOP), S = [...side], I = [...inner];
    for (let i = 1; i <= ROWS_TOP; i++) { const y = D * i / ROWS_TOP; S.push([q.side0(y), y]); I.push(cr[i]); }
    // bend the top about the side seam: the side seam keeps its length, the centre seam gains or loses
    const s = [], n = []; let px = S[0][0], py = S[0][1]; const al = y => q.bend * smooth(-3, D * .72, y);
    for (let i = 0; i < S.length; i++) { if (i) { const a = al((S[i][1] + S[i - 1][1]) / 2), dx = S[i][0] - S[i - 1][0], dy = S[i][1] - S[i - 1][1]; px += dx * Math.cos(a) - dy * Math.sin(a); py += dx * Math.sin(a) + dy * Math.cos(a); }
      const a = al(S[i][1]), vx = I[i][0] - S[i][0], vy = I[i][1] - S[i][1]; s.push([px, py]); n.push([px + vx * Math.cos(a) - vy * Math.sin(a), py + vx * Math.sin(a) + vy * Math.cos(a)]); }
    return { side: s, inner: n, crotchRow: ROWS_LEG, width: q.w, ext: q.e };
  };
  P.front = panel(f, 0); P.back = panel(b, drop); P.meta = { H, D, hipY, inseam: L, kneeG, hemG, drop, cut: c, waistCloth: 2 * (dist(P.front.side.at(-1), P.front.inner.at(-1)) + dist(P.back.side.at(-1), P.back.inner.at(-1))), frontRise: pathLength(P.front.inner.slice(ROWS_LEG)), backRise: pathLength(P.back.inner.slice(ROWS_LEG)), sideLen: pathLength(P.front.side), kneeY };
  return P;
}
export const outline = p => [...p.side, ...[...p.inner].reverse()];
