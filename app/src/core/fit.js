// Finds the cut for one body: sit the trousers on it, pull the waistband level, see how much cloth is missing behind and spare in front, recut, repeat.
import { makeBody } from './body.js'; import { draft } from './draft.js'; import { drape } from './drape.js';
export const FLAT = { back: 0, front: 0, leg: 0 };
export const miss = (r, p) => ({ back: r.lift.backSeam - .035 * p.meta.backRise, front: -(r.lift.frontSeam + .3), leg: (r.rest.hem + r.lift.hem) / 2 + 1.5 });
export function solveCut(d, o = {}, rounds = 6, start = null, tick = null) {
  let c = start || { back: .2, front: .1, leg: 3 }, best = null; const log = [];
  for (let k = 0; k < rounds; k++) { const p = draft(d, { ...o, cut: c }), r = drape(makeBody(d), p, { free: 0, ...o.sim }), e = miss(r, p), cost = Math.hypot(e.back, Math.max(0, e.front), e.leg * .5); log.push({ c, e, cost }); tick?.(k); if (!best || cost < best.cost) best = { cut: c, cost, e, p }; if (cost < .35) break;
    c = { back: clamp(c.back + 1.5 * e.back / p.back.width, 0, .75), front: clamp(c.front + .9 * e.front / p.front.width, 0, .45), leg: clamp(c.leg + .75 * e.leg, -4, 14) }; }
  return { ...best, cm: inCm(best.cut, best.p), log };
}
export const inCm = (c, p) => ({ back: c.back * p.back.width, front: c.front * p.front.width, leg: c.leg });
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
