# Stabilisation verification

Run: `node --test tests/unit/*.test.js`
Run visual browser smoke on Windows with installed Playwright: `npm run test:browser`

Browser smoke checks dynamic DOM geometry and the FX Lab controls. It does **not** constitute an approved pixel-perfect screenshot baseline; no new artwork or viewport image is declared approved.
The SHA-256 asset manifest prevents silent edits to the source cassette/mechanism PNGs.
