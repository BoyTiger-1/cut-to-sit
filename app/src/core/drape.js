// Position-based cloth on the body from body.js. Half of a pair of trousers: one leg, with the centre seams held on the mirror plane x = 0.
import { ROWS_LEG, ROWS_TOP } from './draft.js';
export const CF = 9, CB = 11, N = ROWS_LEG + ROWS_TOP + 1; // columns in the front and back panel, rows
const W = CF + CB;                                         // around the leg: 0 = inner front edge, CF = side seam, W = inner back edge
export const COLS = W + 1, id = (r, c) => r * COLS + c;
export const DEFAULTS = { friction: .35, bandFriction: 3, seatFriction: .8, substeps: 14, settle: 40, sit: 90, rest: 30, lift: 45, free: 40, gravity: 200, sample: 0 };

export function makeCloth(pat) {
  const n = N * COLS, uv = { f: new Float64Array(n * 2), b: new Float64Array(n * 2) };
  for (let r = 0; r < N; r++) for (let c = 0; c <= W; c++) { const p = c <= CF ? pat.front : pat.back, t = c <= CF ? 1 - c / CF : (c - CF) / CB, s = p.side[r], i = p.inner[r], k = id(r, c), a = c <= CF ? uv.f : uv.b; a[2 * k] = s[0] + (i[0] - s[0]) * t; a[2 * k + 1] = s[1] + (i[1] - s[1]) * t; if (c === CF) { const q = pat.back.side[r]; uv.b[2 * k] = q[0]; uv.b[2 * k + 1] = q[1]; } }
  const A = [], B = [], L = [], K = []; const add = (r0, c0, r1, c1, kind) => { const u = Math.max(c0, c1) <= CF ? uv.f : uv.b, i = id(r0, c0), j = id(r1, c1); A.push(i); B.push(j); L.push(Math.hypot(u[2 * i] - u[2 * j], u[2 * i + 1] - u[2 * j + 1])); K.push(kind); };
  for (let r = 0; r < N; r++) for (let c = 0; c < W; c++) add(r, c, r, c + 1, r === N - 1 ? 3 : 0);
  for (let r = 0; r + 1 < N; r++) { for (let c = 0; c <= W; c++) add(r, c, r + 1, c, 0); for (let c = 0; c < W; c++) { add(r, c, r + 1, c + 1, 1); add(r, c + 1, r + 1, c, 1); } }
  for (let r = 0; r < N; r++) for (let c = 0; c + 2 <= W; c++) if (c + 2 <= CF || c >= CF) add(r, c, r, c + 2, 2);
  for (let r = 0; r + 2 < N; r++) for (let c = 0; c <= W; c++) add(r, c, r + 2, c, 2);
  return { n, A: Int32Array.from(A), B: Int32Array.from(B), L: Float64Array.from(L), K: Uint8Array.from(K), uv, pat };
}
export function startShape(cloth, body) { // a loose tube around the standing leg and hips
  const x = new Float64Array(cloth.n * 3), { J, K, A, R } = body, p = cloth.pat;
  for (let r = 0; r < N; r++) {
    const s = p.front.side[r], inF = p.front.inner[r], inB = p.back.inner[r], sb = p.back.side[r], g = Math.hypot(s[0] - inF[0], s[1] - inF[1]) + Math.hypot(sb[0] - inB[0], sb[1] - inB[1]);
    for (let c = 0; c <= W; c++) { const k = 3 * id(r, c);
      if (r <= ROWS_LEG) { const y = -p.meta.inseam * (1 - r / ROWS_LEG), a = -Math.PI / 2 + Math.PI + 0, th = c / W * Math.PI * 2, rad = g / (2 * Math.PI) * 1.02, cx = Math.max(body.jx, rad); x[k] = Math.max(0, cx - rad * Math.cos(th)); x[k + 1] = y; x[k + 2] = J[2] + rad * Math.sin(th); }
      else { const u = (r - ROWS_LEG) / ROWS_TOP, y = u * R, th = c / W * Math.PI, w = g / Math.PI * 1.03; const blend = Math.min(1, u * 3); const px = w * Math.sin(th), pz = w * .82 * Math.cos(th); x[k] = Math.max(0, px); x[k + 1] = y; x[k + 2] = J[2] * (1 - blend) + pz + 0; }
    } }
  return x;
}
// Runs the experiment: put the trousers on standing, let go, sit down over a second or so, settle. Returns frames and measurements.
export function drape(body, pat, o = {}) {
  const q = { ...DEFAULTS, ...o }, cl = makeCloth(pat), { n, A, B, L, K } = cl, x = o.start ? Float64Array.from(o.start) : startShape(cl, body.pose(0)), v = new Float64Array(n * 3), px = new Float64Array(n * 3), m = A.length;
  const dt = 1 / 60 / q.substeps, d = body.d, elastic = d.waist * (o.grip ?? .93) / 2, top = N - 1; let waistNow = 0; for (let i = 0; i < m; i++) if (K[i] === 3) waistNow += L[i]; const gather = Math.min(1, elastic / waistNow), frames = [], tmp = new Float64Array(3);
  const phases = [[q.settle, 0, 0, 'stand'], [q.sit, 0, 90, 'sit'], [q.rest, 90, 90, 'rest'], [q.lift, 90, 90, 'lift'], [q.free, 90, 90, 'free']].filter(p => p[0]), out = {}; let f = 0, total = phases.reduce((a, p) => a + p[0], 0), prev = 0;
  const bandFrom = (top - 1) * COLS, T = .35, lvl = new Float64Array(COLS);
  body.pose(0);
  for (const [cnt, a0, a1, name] of phases) for (let i = 0; i < cnt; i++, f++) {
    const u = (i + 1) / cnt, w0 = a0 + (a1 - a0) * (u * u * (3 - 2 * u)), hold = name === 'stand' && i < cnt * .6, lift = name === 'lift' ? Math.min(1, u * 2) : 0, w1 = prev; prev = w0; if (lift && !i) for (let c = 0; c <= W; c++) lvl[c] = x[3 * id(top, c) + 1];
    for (let s = 0; s < q.substeps; s++) {
      const ang = w1 + (w0 - w1) * (s + 1) / q.substeps, before = body.angle, Kz = body.K[2], Ky = body.K[1], Kx = body.jx, seatWas = body.seat; body.pose(ang); const da = (ang - before) * Math.PI / 180, dKy = body.K[1] - Ky, dKz = body.K[2] - Kz, dx = body.jx - Kx, cs = Math.cos(da), sn = Math.sin(da), J = body.J, sitting = body.t > .5, seat = body.seat;
      for (let k = 0; k < n; k++) { const j = 3 * k; v[j + 1] -= q.gravity * dt; for (let e = 0; e < 3; e++) { v[j + e] *= .994; const g = v[j + e]; v[j + e] = g > 220 ? 220 : g < -220 ? -220 : g; px[j + e] = x[j + e]; x[j + e] += v[j + e] * dt; } }
      for (let k = 0; k < m; k++) { const a = 3 * A[k], b = 3 * B[k]; let ex = x[b] - x[a], ey = x[b + 1] - x[a + 1], ez = x[b + 2] - x[a + 2]; const l = Math.sqrt(ex * ex + ey * ey + ez * ez) + 1e-9, kind = K[k]; let rest = L[k], st;
        if (kind === 0) st = l > rest ? .5 : .004; else if (kind === 1) st = l > rest ? .08 : .002; else if (kind === 2) st = l > rest ? 0 : .003; else { rest *= gather; st = l > rest ? .5 : .02; }
        const c = st * (l - rest) / l; ex *= c; ey *= c; ez *= c; x[a] += ex; x[a + 1] += ey; x[a + 2] += ez; x[b] -= ex; x[b + 1] -= ey; x[b + 2] -= ez; }
      for (let r = ROWS_LEG; r < N; r++) { x[3 * id(r, 0)] = 0; x[3 * id(r, W)] = 0; }
      for (let r = 0; r <= ROWS_LEG; r++) { const a = 3 * id(r, 0), b = 3 * id(r, W); for (let e = 0; e < 3; e++) { const c = (x[a + e] + x[b + e]) / 2; x[a + e] = x[b + e] = c; } }
      if (hold) for (let c = 0; c <= W; c++) x[3 * id(top, c) + 1] = body.R; if (lift) for (let c = 0; c <= W; c++) x[3 * id(top, c) + 1] = lvl[c] + (body.R - lvl[c]) * lift;
      for (let k = 0; k < n; k++) { const j = 3 * k; if (x[j] < 0) x[j] = 0; let X = x[j], Y = x[j + 1], Z = x[j + 2]; const s0 = body.sdf(X, Y, Z);
        if (s0 < T) { const h = .05, gx = body.sdf(X + h, Y, Z) - s0, gy = body.sdf(X, Y + h, Z) - s0, gz = body.sdf(X, Y, Z + h) - s0, gl = Math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-12, pen = Math.min(T - s0, 2.5), nx = gx / gl, ny = gy / gl, nz = gz / gl; X += nx * pen; Y += ny * pen; Z += nz * pen;
          // the skin moves too: thigh turns about the hip joint, shank follows the knee
          const bx = px[j], by = px[j + 1], bz = px[j + 2]; let mx = 0, my = 0, mz = 0; const along = (by - J[1]) * (body.K[1] - J[1]) + (bz - J[2]) * (body.K[2] - J[2]), L2 = body.L1 * body.L1, h1 = along / L2; if ((body.K[1] - by) * body.L1 > (by - body.K[1]) * (J[1] - body.K[1]) + (bz - body.K[2]) * (J[2] - body.K[2])) { my = dKy; mz = dKz; mx = dx; } else if (h1 > .02) { const g = Math.min(1, h1 / .25), yy = by - J[1], zz = bz - J[2]; my = g * (yy * cs + zz * sn - yy); mz = g * (zz * cs - yy * sn - zz); mx = dx * g; }
          let tx = X - bx - mx, ty = Y - by - my, tz = Z - bz - mz; const dn = tx * nx + ty * ny + tz * nz; tx -= dn * nx; ty -= dn * ny; tz -= dn * nz; const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) + 1e-12, under = sitting && Y < seat + 1.2 && ny < -.5, lim = lift && i < cnt * .8 ? .02 * pen : (under ? q.seatFriction * 4 : k >= bandFrom ? q.bandFriction : q.friction) * pen, fr = Math.min(1, lim / tl); X -= tx * fr; Y -= ty * fr; Z -= tz * fr; if (X < 0) X = 0; }
        if (sitting && Y < seat - .05 && Y > seat - 4 && Z < body.K[2] - 9.5) { if (px[j + 1] > seatWas - .8) Y = seat - .05; else Z = body.K[2] - 9.5; } // cloth that hangs in front of the chair stays in front of it
        x[j] = X; x[j + 1] = Y; x[j + 2] = Z; }
      for (let k = 0; k < 3 * n; k++) v[k] = (x[k] - px[k]) / dt;
    }
    if (q.sample && (f % q.sample === q.sample - 1 || f === total - 1)) frames.push({ angle: w0, phase: name, x: Float32Array.from(x) }); o.onframe?.(f + 1, total, x, w0);
    if (i === cnt - 1) out[name] = measure(body, cl, x);
  }
  return { x, frames, cloth: cl, ...out, strain: strain(cl, x) };
}
export function strain(cl, x) { const s = new Float32Array(cl.n), w = new Float32Array(cl.n); for (let k = 0; k < cl.A.length; k++) { if (cl.K[k] !== 0) continue; const a = 3 * cl.A[k], b = 3 * cl.B[k], l = Math.hypot(x[a] - x[b], x[a + 1] - x[b + 1], x[a + 2] - x[b + 2]) / cl.L[k] - 1; for (const e of [cl.A[k], cl.B[k]]) { s[e] = Math.max(s[e], l); w[e]++; } } return s; }
export function measure(body, cl, x) {
  const top = N - 1, y = c => x[3 * id(top, c) + 1] - body.R; let hem = 0; for (let c = 0; c < W; c++) hem += x[3 * id(0, c) + 1] / W;
  const st = strain(cl, x), seat = []; for (let r = ROWS_LEG - 4; r < N - 1; r++) for (let c = CF; c <= W; c++) seat.push(st[id(r, c)]); seat.sort((a, b) => a - b);
  // centre seams: length of the path they lie along, against the length of cloth in them (waistband to crotch point)
  const seam = (c, uv) => { let on = 0, cloth = 0; for (let r = ROWS_LEG; r < N - 1; r++) { const a = 3 * id(r, c), b = 3 * id(r + 1, c), i = id(r, c), j = id(r + 1, c); on += Math.hypot(x[a] - x[b], x[a + 1] - x[b + 1], x[a + 2] - x[b + 2]); cloth += Math.hypot(uv[2 * i] - uv[2 * j], uv[2 * i + 1] - uv[2 * j + 1]); } return on - cloth; };
  return { back: y(W), front: y(0), side: y(CF), hem: hem - body.A[1], pull: seat[Math.floor(seat.length * .95)], backSeam: seam(W, cl.uv.b), frontSeam: seam(0, cl.uv.f) };
}
