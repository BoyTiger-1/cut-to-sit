// lets Node read the app's JSON data the way Vite does
import { registerHooks } from 'node:module'; registerHooks({ load(u, c, n) { return u.endsWith('.json') ? n(u, { ...c, importAttributes: { type: 'json' } }) : n(u, c); } });
