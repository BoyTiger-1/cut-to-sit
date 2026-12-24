// One-page fitting record: what was measured, what was worked out, how the cut differs from a standing one, and every fitting so far.
import { Page, PAPER, pdf, letterhead } from './pdf.js';
export function recordPdf({ name, date, rows, change, versions, paper = 'a4' }) {
  const [w, h] = PAPER[paper], g = new Page(w, h), L = 2, R = w - 2, C = [L, 10.4, 14.2]; let y = letterhead(g, 'Fitting record', name, date);
  const head = t => { y -= .5; g.text(L, y, t, .5, { bold: true }); y -= .25; g.path([[L, y], [R, y]], { close: false, width: .04 }); y -= .55; }, line = (cells, bold) => { cells.forEach((c, i) => g.text(C[i], y, c, .38, { bold })); y -= .18; g.path([[L, y], [R, y]], { close: false, width: .012, stroke: .75 }); y -= .5; };
  head('Measurements, seated'); line(['', 'Value', 'How we have it'], true); for (const r of rows) line([r.label, r.value, r.how]);
  head('Change from a trouser cut for standing'); for (const [a, b] of change) line([a, b, '']);
  head('Fittings'); if (!versions.length) line(['No fitting recorded yet.', '', '']); for (const v of versions.slice(-6)) { g.text(L, y, `Version ${v.n}, ${v.date}`, .38, { bold: true }).text(C[0] + 5.4, y, v.note.slice(0, 70), .38); y -= .18; g.path([[L, y], [R, y]], { close: false, width: .012, stroke: .75 }); y -= .5; }
  let b = 2.9; for (const t of ['Estimated values come from ANSUR II, a public US Army survey of 6,068 people. The range should hold the', 'true value 8 times in 10. The fit has been checked by computer simulation only, so sew a test pair first.', 'This is not medical advice. Check the skin after wear, and ask a nurse or therapist about any mark that does not fade.']) { g.text(L, b, t, .3); b -= .45; }
  return pdf([g], `Fitting record: ${name}`);
}
