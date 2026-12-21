const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'visual/ts04-track-corrections.css'),'utf8');
const js=fs.readFileSync(path.join(root,'visual/ts03-track-controls.js'),'utf8');
test('TS04 scoped CSS loads after TS03 without replacing any production script',()=>{
 assert.ok(html.includes('visual/ts04-track-corrections.css'));
 assert.ok(html.indexOf('visual/ts04-track-corrections.css')>html.indexOf('visual/ts03-track-controls.js'));
 assert.match(html,/DM-P06R-PC04-TS04/);
});
test('TS04 uses one rotating coloured knob pointer, not a fixed duplicate',()=>{
 assert.match(css,/\.knob::after/);
 assert.match(css,/rotate\(var\(--knob-angle,0deg\)\)/);
 assert.match(css,/background:var\(--ch\)/);
});
test('TS04 preserves PAN/LEVEL range controls and wheel interaction',()=>{
 assert.match(css,/input\.pan/);assert.match(css,/input\.level/);
 assert.match(css,/grid-template-areas:'title title title' 'left slider right'/);
 assert.match(js,/addEventListener\('wheel'/);
 assert.match(js,/dispatchEvent\(new Event\('input'/);
});
test('TS04 has eight-step rectangular LED segmentation and black level cap',()=>{
 assert.match(css,/height:106px!important/);
 assert.match(css,/repeating-linear-gradient\(to top,transparent 0 11px/);
 assert.match(css,/\.rc180zLevelBay input\.level::-webkit-slider-thumb/);
});
test('TS04 uses local Orbitron Black on fascia headings only',()=>{
 assert.match(css,/\.rc180zControlBay>h3/);
 assert.match(css,/font-weight:900!important/);
 assert.doesNotMatch(css,/\.miniLaneHead.*OrbitronShell/);
});
