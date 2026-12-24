export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const go = r => { location.hash = '#/' + r; };
let tid; export function toast(msg, action) { const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action[0])}</button>` : ''}`; t.classList.add('on'); clearTimeout(tid); if (action) $('button', t).onclick = () => { action[1](); t.classList.remove('on'); }; tid = setTimeout(() => t.classList.remove('on'), action ? 7000 : 3500); }
export const say = (cm, unit = 'cm', dp = 1) => { const v = unit === 'in' ? cm / 2.54 : cm; return `${(+v.toFixed(dp)).toString()} ${unit === 'in' ? 'in' : 'cm'}`; };
export function download(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
export async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } }
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pattern';
export const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const radios = (name, list, value) => `<div class="seg" role="radiogroup">${list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === value ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
