// Fills in the measurements a seated person cannot take, says how sure it is, spots likely slips of the tape, and picks the most useful one to take next.
// Two multivariate normals (men and women in ANSUR II) are mixed by how well each explains the numbers given.
export const VARS = ['weight', 'stature', 'waist', 'sitRise', 'hipBreadthSit', 'thighClear', 'buttockKnee', 'kneeHeight', 'thigh', 'lowThigh', 'calf', 'ankle', 'hip', 'hipBreadth', 'buttockDepth', 'waistBreadth', 'waistDepth', 'crotchLoop', 'crotchBack', 'rise', 'buttockUp', 'hipJointUp'];
export const TAPE = { weight: 1.5, stature: 2, waist: 1.2, sitRise: 1.2, hipBreadthSit: 1.2, thighClear: .8, buttockKnee: 1.2, kneeHeight: .8, thigh: 1.2, lowThigh: .8, calf: .6, ankle: .5, hip: 1.5 }; // assumed spread of one careful home reading, cm (kg for weight)
// How much a centimetre of doubt about each number moves an edge of the pattern.
export const MATTERS = { hip: .25, rise: 1, crotchLoop: .5, buttockKnee: 1, kneeHeight: 1, thigh: .3, waist: .15, lowThigh: .3, hipJointUp: .6, buttockDepth: .4 };
const I = Object.fromEntries(VARS.map((v, i) => [v, i])), n = VARS.length;
export function fitModel(rows) { const out = {}; for (const s of ['M', 'F']) { const R = rows.filter(r => r.sex === s), m = VARS.map(v => R.reduce((a, r) => a + r[v], 0) / R.length), C = VARS.map(() => new Array(n).fill(0)); for (const r of R) for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) C[i][j] += (r[VARS[i]] - m[i]) * (r[VARS[j]] - m[j]); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) C[j][i] = C[i][j] = C[i][j] / (R.length - 1); out[s] = { m, C }; } return out; }
function chol(A) { const k = A.length, L = A.map(() => new Float64Array(k)); for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let t = 0; t < j; t++) s -= L[i][t] * L[j][t]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / L[j][j]; } return L; }
const fwd = (L, b) => { const x = Float64Array.from(b); for (let i = 0; i < x.length; i++) { for (let t = 0; t < i; t++) x[i] -= L[i][t] * x[t]; x[i] /= L[i][i]; } return x; };
function condition({ m, C }, given, noise, wantCov) {
  const K = Object.keys(given).filter(k => k in I && Number.isFinite(given[k])).map(k => I[k]), v = new Float64Array(n), sd = new Float64Array(n), S = K.map((a, i) => K.map((b, j) => C[a][b] + (i === j ? noise[a] ** 2 : 0))), L = chol(S), y = fwd(L, K.map(a => given[VARS[a]] - m[a])), Z = []; let ll = 0; for (let i = 0; i < K.length; i++) ll -= Math.log(L[i][i]) + y[i] * y[i] / 2;
  for (let i = 0; i < n; i++) { const z = fwd(L, K.map(a => C[i][a])); Z.push(z); let mu = m[i], va = C[i][i]; for (let t = 0; t < K.length; t++) { mu += z[t] * y[t]; va -= z[t] * z[t]; } v[i] = mu; sd[i] = Math.sqrt(Math.max(va, 1e-6)); }
  const cov = wantCov ? (a, b) => { let s = C[a][b]; for (let t = 0; t < K.length; t++) s -= Z[a][t] * Z[b][t]; return s; } : null; return { v, sd, ll, cov };
}
const noiseOf = (coarse = 0) => VARS.map(v => Math.hypot(TAPE[v] ?? 1, coarse));
export function guess(model, given, { shape = 'either', coarse = 0, wantCov = false } = {}) {
  const N = noiseOf(coarse), types = shape === 'either' ? ['M', 'F'] : [shape], P = types.map(s => condition(model[s], given, N, wantCov)), top = Math.max(...P.map(p => p.ll)), w = P.map(p => Math.exp(p.ll - top)), W = w.reduce((a, b) => a + b, 0), value = {}, sd = {};
  VARS.forEach((k, i) => { const mu = P.reduce((a, p, j) => a + w[j] / W * p.v[i], 0); value[k] = mu; sd[k] = Math.sqrt(P.reduce((a, p, j) => a + w[j] / W * (p.sd[i] ** 2 + (p.v[i] - mu) ** 2), 0)); });
  value.rise = Math.max(10, value.rise); return { value, sd, parts: P, w: w.map(x => x / W) };
}
// Doubt left in the pattern, as one number in centimetres.
export const doubt = sd => Math.sqrt(Object.entries(MATTERS).reduce((a, [k, w]) => a + (w * sd[k]) ** 2, 0));
export function nextBest(model, given, can, opt) { const g = guess(model, given, { ...opt, wantCov: true }), N = noiseOf(opt?.coarse), base = doubt(g.sd); return can.filter(k => !Number.isFinite(given[k])).map(k => { const i = I[k]; let s = 0; for (const [q, w] of Object.entries(MATTERS)) { const j = I[q]; let va = 0; g.parts.forEach((p, t) => { const c = p.cov(i, j), v = p.cov(i, i) + N[i] ** 2; va += g.w[t] * (p.cov(j, j) - c * c / v); }); s += w * w * va; } return { k, gain: base - Math.sqrt(Math.max(s, 0)) }; }).sort((a, b) => b.gain - a.gain); }
// Compares each number with what the others say it should be.
export function check(model, given, opt = {}) { const out = []; const ks = Object.keys(given).filter(k => Number.isFinite(given[k])); if (ks.length < 3) return out; for (const k of ks) { const rest = { ...given }; delete rest[k]; const g = guess(model, rest, opt), s = Math.hypot(g.sd[k], TAPE[k] ?? 1, opt.coarse || 0), z = (given[k] - g.value[k]) / s; if (Math.abs(z) > 3.2) { const inch = Math.abs(given[k] * 2.54 - g.value[k]) < 1.6 * s; out.push({ k, z, expect: g.value[k], lo: g.value[k] - 2 * s, hi: g.value[k] + 2 * s, inch }); } } return out.sort((a, b) => Math.abs(b.z) - Math.abs(a.z)); }
