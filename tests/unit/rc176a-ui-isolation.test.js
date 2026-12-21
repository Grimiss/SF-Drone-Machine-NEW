/* Static integration guards for the visually focused RC176a checkpoint. */
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'../..');const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
test('Efexascope open toggles exclusive column state without removing neighboring audio state',()=>{
 assert.match(js,/stack\.classList\.toggle\('efxExpanded',open\)/);
 assert.match(js,/stack\.classList\.remove\('oscExpanded','deloExpanded'\)/);
 assert.match(css,/\.scopeStack\.efxExpanded>\[data-scope-module="oscifilter"\][\s\S]*?\[data-scope-module="modoscope"\]\{display:none!important/);
 assert.match(css,/\.scopeStack\.efxExpanded>\[data-scope-module="fxscope"\]\{[\s\S]*?width:275px!important;height:789px!important/);
});
test('Expanded control panel precedes the radar, which stays clipped inside scope column',()=>{
 assert.match(css,/\.scopeStack\.efxExpanded>\[data-scope-module="fxscope"\] \.scopeDetail\{[\s\S]*?grid-row:1!important/);
 assert.match(css,/\.scopeStack\.efxExpanded>\[data-scope-module="fxscope"\] \.scopeVisual\{[\s\S]*?grid-row:2!important/);
 assert.match(css,/\.scopeStack\.efxExpanded>\[data-scope-module="fxscope"\]\{[\s\S]*?contain:layout paint size!important/);
});
test('RGBY satellites are visual observers driven by actual track meters and scope XY',()=>{
 const draw=js.slice(js.indexOf(' // RC176a visual-only RGBY track satellites:'),js.indexOf('g.globalAlpha=1;g.shadowBlur=0;const p=engine.xy;'));
 assert.match(draw,/meterDisplay\[i\]/);assert.match(draw,/engine\.xy/);assert.match(draw,/tr\.pan/);
 assert.match(draw,/satellite\.vx/);assert.match(draw,/satellite\.vy/);
 assert.doesNotMatch(draw,/applyRackParams\(|state\.[\w.]+\s*=|engine\.write\(/);
});
