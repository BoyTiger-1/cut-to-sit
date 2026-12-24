// How closely does the drawn body match the tape on real people? Compares girths and paths with ANSUR II.
import { readFileSync } from 'node:fs'; import { makeBody, ring, length } from '../src/core/body.js';
const B = JSON.parse(readFileSync(new URL('../../data_raw/bodies.json', import.meta.url))), q = (a, p) => a.sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
const E = {}, put = (k, m, t) => (E[k] ??= []).push(m - t), F = [0, 0, 1], X = [1, 0, 0], Y = [0, -1, 0];
for (const d of B) { const b = makeBody(d), yb = Math.min(d.buttockUp, d.rise * .45);
  put('waist', 2 * length(ring(b, [0, d.rise, 0], F, X, 0, Math.PI)), d.waist); put('hip', 2 * length(ring(b, [0, yb, 0], F, X, 0, Math.PI)), d.hip);
  const w = Math.atan2(d.rise * .45, d.waistDepth / 2), p = ring(b, [0, d.rise * .55, 0], F, Y, -w, Math.PI + w); put('crotchLoop', length(p), d.crotchLoop); const i = p.reduce((m, v, k) => v[1] < p[m][1] ? k : m, 0); put('crotchBack', length(p.slice(i)), d.crotchBack);
  b.pose(90); put('sit hip width', 2 * Math.max(...ring(b, [0, yb, 0], F, X, 0, Math.PI).map(v => v[0])), d.hipBreadthSit); }
for (const k in E) console.log(k.padEnd(16), 'bias', (E[k].reduce((a, b) => a + b) / E[k].length).toFixed(1), 'median |miss|', q(E[k].map(Math.abs), .5).toFixed(1), 'p90', q(E[k].map(Math.abs), .9).toFixed(1));
