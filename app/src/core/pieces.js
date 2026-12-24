// Turns the two drafted panels into the pieces you cut: seam allowance, hems, notches, pocket, waistband, and different left and right legs.
import { draft, ROWS_LEG } from './draft.js';
export const SA = 1.5, HEM = 4, WAIST = 1.5;
const area = p => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
// Pushes each edge outwards by its own allowance and joins neighbours with a limited mitre.
export function offset(poly, allow) {
  const n = poly.length, sgn = area(poly) > 0 ? 1 : -1, E = poly.map((p, i) => { const q = poly[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1e-9, a = typeof allow === 'function' ? allow(i) : allow; return { nx: sgn * dy / l, ny: -sgn * dx / l, a, p, q }; });
  return poly.map((p, i) => { const e = E[(i + n - 1) % n], f = E[i], det = e.nx * f.ny - e.ny * f.nx; if (Math.abs(det) < .05) { const a = (e.a + f.a) / 2; return [p[0] + (e.nx + f.nx) / 2 * a, p[1] + (e.ny + f.ny) / 2 * a]; } let x = (e.a * f.ny - f.a * e.ny) / det, y = (f.a * e.nx - e.a * f.nx) / det; const l = Math.hypot(x, y), m = 1.8 * Math.max(e.a, f.a, .01); if (l > m) { x *= m / l; y *= m / l; } return [p[0] + x, p[1] + y]; });
}
export const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x: a, y: b, w: c - a, h: d - b }; };
export const polyArea = p => Math.abs(area(p));
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
export function curve(p, k = 3) { const o = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; for (let j = 0; j < k; j++) o.push([0, 1].map(e => cat(a[e], b[e], c[e], d[e], j / k))); } o.push(p.at(-1)); return o; }
function panelPiece(P, name, count, side) {
  const s = P.side, inn = P.inner, n = s.length, S = curve(s), Q = [...curve(inn.slice(0, ROWS_LEG + 1)), ...curve(inn.slice(ROWS_LEG)).slice(1)], N = S.length, line = [...S, ...Q.reverse()]; // up the side, across the waist, down the inner edge, across the hem
  const cut = offset(line, i => i === N - 1 ? WAIST : i === line.length - 1 ? HEM : SA), knee = Math.round(ROWS_LEG * .45), hip = ROWS_LEG + 6;
  const notch = (a, b) => [a, b], marks = [notch(s[knee], s[knee + 1]), notch(s[hip], s[hip + 1]), notch(inn[knee], inn[knee + 1]), notch(inn[ROWS_LEG + 6], inn[ROWS_LEG + 7])];
  const mid = r => [(s[r][0] + inn[r][0]) / 2, (s[r][1] + inn[r][1]) / 2], g = mid(ROWS_LEG);
  return { name, side, count, line, cut, marks, grain: [[g[0], g[1] - 6], [g[0], g[1] - 46]], label: mid(Math.round(ROWS_LEG * .8)), waist: [s[n - 1], inn[n - 1]], hem: [inn[0], s[0]], rows: { crotch: ROWS_LEG } };
}
const rect = (name, w, h, count, note) => { const line = [[0, 0], [w, 0], [w, h], [0, h]]; return { name, count, line, cut: offset(line, SA), marks: [], grain: [[w / 2, h * .15], [w / 2, h * .85]], label: [w / 2, h / 2], note }; };
export const ELASTIC = 4;
export function makePieces(d, opt = {}, cut) {
  const { ease, leg, pocket = true, shortL = 0, shortR = 0, opening = 'pull' } = opt, base = draft(d, { ease, leg, cut }), L = base.meta.inseam, one = (short, side, count) => { const p = short ? draft(d, { ease, leg, cut, inseam: Math.max(8, L - (cut?.leg || 0) - short) }) : base; return [panelPiece(p.front, 'Front', count, side), panelPiece(p.back, 'Back', count, side)]; };
  const legs = shortL === shortR ? one(shortL, 'both', 2) : [...one(shortL, 'left', 1), ...one(shortR, 'right', 1)], out = [...legs], w = base.meta.waistCloth;
  out.push(rect('Waistband', ELASTIC * 2 + 1, w / 2, 2, 'folds over the elastic'));
  if (pocket) out.push(rect('Lap pocket', 16, 19, 2, 'sits on top of the thigh'));
  if (opening === 'side') out.push(rect('Side flap', 5, 32, 2, 'goes behind the side zip'));
  return { pieces: out, base, meta: { ...base.meta, elastic: Math.round(d.waist * .93), side: base.meta.sideLen } };
}
// every piece as many times as it is cut, mirrored for the second copy
export const expand = pieces => pieces.flatMap((p, k) => Array.from({ length: p.count }, (_, i) => ({ k, i, name: p.name, poly: i % 2 || p.side === 'right' ? p.cut.map(([x, y]) => [-x, y]) : p.cut })));
