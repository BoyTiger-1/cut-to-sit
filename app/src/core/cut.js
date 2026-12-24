// The cut for a body without running the drape: a small regression on cuts the drape solver found for real bodies (scripts/fitcut.mjs).
import fit from '../data/cut-model.json';
export const FEATS = ['waist', 'hip', 'thigh', 'rise', 'crotchLoop', 'buttockDepth', 'waistDepth', 'hipBreadthSit', 'buttockKnee', 'kneeHeight', 'hipJointUp', 'thighClear', 'buttockUp', 'crotchBack', 'hipBreadth', 'waistBreadth'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const features = d => { const z = FEATS.map((k, i) => (d[k] - fit.mean[i]) / fit.sd[i]); return [1, ...z]; };
// adj: centimetres added after a fitting. Back and front widths turn centimetres at the centre seam into the angle the pattern opens by.
export function predictCut(d, adj = { back: 0, front: 0, leg: 0 }, solved = null) { const f = features(d), y = solved ? [solved.back, solved.front, solved.leg] : fit.coef.map(c => c.reduce((a, w, i) => a + w * f[i], 0)), wb = d.hip * 1.03 / 4 + 3, wf = wb - 2; const cm = { back: clamp(y[0] + (adj.back || 0), 0, 18), front: clamp(y[1] + (adj.front || 0), 0, 11), leg: clamp(y[2] + (adj.leg || 0), -6, 20) }; return { back: cm.back / wb, front: cm.front / wf, leg: cm.leg, cm }; }
