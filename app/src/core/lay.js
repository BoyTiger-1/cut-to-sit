// Fits pattern pieces onto a length of cloth. Pieces keep the grain and may only be turned end to end.
// Each piece becomes rows of bits on a 1 cm grid; the first free spot nearest the start of the cloth is taken, and the order is improved by trial.
import { box, polyArea } from './pieces.js';
export function raster(poly, flip, gap = .35) {
  const b = box(poly), P = poly.map(([x, y]) => { const u = x - b.x, v = y - b.y; return flip ? [b.w - u, b.h - v] : [u, v]; }), w = Math.ceil(b.w + 2 * gap), h = Math.ceil(b.h + 2 * gap), words = (w >> 5) + 2, rows = new Int32Array(h * words), n = P.length;
  for (let r = 0; r < h; r++) { let lo = 1e9, hi = -1e9; const spans = []; for (const y of [r - gap, r + .25 - gap, r + .5 - gap, r + .75 - gap, r + 1 - gap]) { const X = []; for (let i = 0; i < n; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % n]; if ((y1 <= y) !== (y2 <= y)) X.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1)); } X.sort((a, c) => a - c); for (let i = 0; i + 1 < X.length; i += 2) spans.push([X[i], X[i + 1]]); }
    if (!spans.length) { const c = Math.min(b.h, Math.max(0, r - gap + .5)); for (const [x, y] of P) if (Math.abs(y - c) < .8) { lo = Math.min(lo, x); hi = Math.max(hi, x); } if (hi >= lo) spans.push([lo, hi]); }
    for (const [a, c] of spans) for (let x = Math.max(0, Math.floor(a)); x < Math.min(w, Math.ceil(c + 2 * gap)); x++) rows[r * words + (x >> 5)] |= 1 << (x & 31); }
  return { w, h, words, rows, b, flip };
}
class Cloth { constructor(W) { this.W = W; this.n = (W >> 5) + 2; this.rows = new Int32Array(this.n * 4000); this.used = 0; }
  fits(p, x, y) { const s = x >> 5, k = x & 31, { h, words, rows } = p, n = this.n, R = this.rows; for (let r = 0; r < h; r++) { const o = (y + r) * n + s, q = r * words; let carry = 0; for (let j = 0; j < words; j++) { const v = rows[q + j], m = k ? (v << k) | carry : v; if (m && s + j < n && (R[o + j] & m)) return false; carry = k ? v >>> (32 - k) : 0; } } return true; }
  put(p, x, y) { const s = x >> 5, k = x & 31, { h, words, rows } = p; for (let r = 0; r < h; r++) { const o = (y + r) * this.n + s, q = r * words; let carry = 0; for (let j = 0; j < words; j++) { const v = rows[q + j], m = k ? (v << k) | carry : v; if (s + j < this.n) this.rows[o + j] |= m; carry = k ? v >>> (32 - k) : 0; } } this.used = Math.max(this.used, y + h); } }
function place(items, order, flips, W, limit) { const c = new Cloth(W), at = []; for (const i of order) { const p = items[i].r[flips[i]]; if (p.w > W) return null; let done = false; for (let y = 0; !done; y++) { if (y + p.h > limit || y > 3800) return null; for (let x = 0; x + p.w <= W; x++) if (c.fits(p, x, y)) { c.put(p, x, y); at.push({ i, x, y, flip: flips[i] }); done = true; break; } } } return { used: c.used, at }; }
// polys: outlines in cm. width: usable cloth width. Returns the shortest length found and where each piece goes.
export function layout(polys, width, { oneWay = false, tries = 60, ms = 2500, seed = 3, onprogress } = {}) {
  const W = Math.floor(width), items = polys.map(p => ({ r: [raster(p, false), raster(p, true)], a: polyArea(p) })), n = items.length; let s = seed; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  let order = items.map((_, i) => i).sort((a, b) => items[b].a - items[a].a), flips = items.map(() => 0), best = null, t0 = performance.now(); const consider = (o, f) => { const r = place(items, o, f, W, best ? best.used : 4000); if (r && (!best || r.used < best.used || (r.used === best.used && rnd() < .3))) { best = r; order = o; flips = f; } };
  consider(order, flips); if (!oneWay) { consider(order, flips.map((_, i) => i % 2)); const f = flips.map(() => 0); order.forEach((i, k) => f[i] = k % 2); consider(order, f); }
  for (let k = 0; k < tries && performance.now() - t0 < ms && best; k++) { const o = [...order], f = [...flips], q = rnd(); if (q < .7) { const a = Math.floor(rnd() * n), b = Math.floor(rnd() * n); [o[a], o[b]] = [o[b], o[a]]; } if (!oneWay && q > .4) { const a = Math.floor(rnd() * n); f[a] ^= 1; } consider(o, f); if (k % 10 === 0) onprogress?.(k / tries); }
  if (!best) return null; const area = items.reduce((a, i) => a + i.a, 0);
  return { length: best.used, width: W, area, waste: 1 - area / (best.used * W), placed: best.at.map(({ i, x, y, flip }) => { const b = items[i].r[flip].b, g = .35; return { i, poly: polys[i].map(([u, v]) => { const px = u - b.x, py = v - b.y; return flip ? [x + g + b.w - px, y + g + b.h - py] : [x + g + px, y + g + py]; }) }; }) };
}
// The usual way: cloth folded in half, selvedge to selvedge, each piece cut once through both layers.
export const folded = (singles, width, o) => layout(singles, width / 2 - .5, { ...o, oneWay: o?.oneWay });
