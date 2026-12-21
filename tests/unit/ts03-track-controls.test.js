const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'visual/ts03-track-controls.css'),'utf8');
const js=fs.readFileSync(path.join(root,'visual/ts03-track-controls.js'),'utf8');
test('TS03 loads scoped presentation files after the TS02 dialog files',()=>{
 assert.ok(html.indexOf('visual/ts03-track-controls.css')>html.indexOf('visual/transport-scrub-settings.js'));
 assert.ok(html.includes('visual/ts03-track-controls.js'));
});
test('TS03 half speed label and mouse wheel reuse authoritative controls',()=>{
 assert.match(js,/button\.textContent='½ SPD'/);
 assert.match(js,/\.track input\.pan/);
 assert.match(js,/\.track input\.level/);
 assert.match(js,/dispatchEvent\(new Event\('input'/);
 assert.match(js,/dispatchEvent\(new Event\('change'/);
});
test('TS03 scope includes all four track fascia headings and muted arrow',()=>{
 assert.match(css,/\.rc180zControlBay>h3/);
 assert.match(css,/OrbitronShell/);
 assert.match(css,/\.rc180arDirectionArrow/);
 assert.match(css,/opacity:\.6!important/);
 assert.match(css,/background:var\(--ch\)/);
});
