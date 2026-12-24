// One background worker at a time; asking again cancels the last job.
let w = null, n = 0; export function job(msg, on) { stop(); const id = ++n; w = new Worker(new URL('../worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { if (data.id === id) on(data); }; w.onerror = () => on({ error: 'The page could not finish the sum on this device.' }); w.postMessage({ ...msg, id }); return stop; }
export function stop() { w?.terminate(); w = null; }
