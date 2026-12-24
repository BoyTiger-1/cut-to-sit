# Run Cut to Sit

You need Node 22.15 or newer.

```
cd app
npm install
npm run build
npm run preview
```

Open http://localhost:5137/

The build in `app/dist` uses relative paths, so it can go in any folder on any static host, GitHub Pages included. Opening `index.html` straight from disk won't work, because browsers block module scripts there.

## Tests

```
cd app
npm test
npm run build && npm run e2e
```

`npm run e2e` serves `dist` from a sub-folder and drives it in a headless browser. It looks for Playwright's headless Chromium in the macOS cache. Anywhere else, set `CHROME` to a browser's path.

## Rebuild the numbers (optional)

The results are already in the repo. To make them again, download the two ANSUR II public CSV files into `data_raw/ansur`, then:

```
.venv/bin/python -I pipeline/slim.py
.venv/bin/python -I pipeline/sample.py
cd app
node scripts/fitbody.mjs     # body model and its test on unseen people
node scripts/cuts.mjs        # solves 260 bodies, slow
node scripts/fitcut.mjs      # quick formula and results page
node scripts/home.mjs        # home page animation
node scripts/extra.mjs 0     # settings 0 to 6, then "write"
```
