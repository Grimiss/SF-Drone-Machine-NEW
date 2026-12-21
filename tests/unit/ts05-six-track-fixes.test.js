const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const css=read('visual/ts05-six-track-fixes.css'),js=read('visual/refinement.js'),html=read('index.html');
test('TS05 scoped stylesheet remains after TS04 in TS06 successor checkpoint',()=>{assert.ok(html.indexOf('ts05-six-track-fixes.css')>html.indexOf('ts04-track-corrections.css'));assert.ok(html.indexOf('ts06-track-font-pan.css')>html.indexOf('ts05-six-track-fixes.css'));assert.match(html,/DM-P06R-PC04-TS06/)});
test('LEVEL visible physical cap is dark, track coloured and constrained to mount',()=>{assert.match(css,/\.level-physical \.physical-cap/);assert.match(css,/var\(--ch\)/);assert.match(js,/mount\.clientHeight-2\*half/);assert.match(js,/half\+\(1-v\)\*travel/);assert.doesNotMatch(js,/\(4\+\(1-v\)\*84\)/)});
test('PAN has visible midpoint and dark border on native cap',()=>{assert.match(css,/\.panRow::after/);assert.match(css,/background:#c4ccc9/);assert.match(css,/border:1px solid #1b2425/)});
test('Only SVG knob pointer remains and it uses channel colour',()=>{assert.match(css,/\.knob::after\{display:none!important/);assert.match(js,/stroke="var\(--ch,#d3dbc8\)"/);assert.match(css,/\.restored-knob-pointer/)});
test('Shell headings visible and Orbitron Black without changing heading height',()=>{assert.match(css,/visibility:visible!important/);assert.match(css,/font-weight:900!important/);assert.match(css,/font-size:19px!important/);assert.doesNotMatch(css,/height:26px/)});
