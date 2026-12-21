const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../../style.css'),'utf8');
test('full current-speed material is labelled separately from selected physical playback window',()=>{
 assert.match(js,/material=g\.totalAudible/);
 assert.match(js,/FULL MATERIAL \$\{material\.toFixed\(1\)\}s/);
 assert.match(js,/TAPE WINDOW \$\{g\.audibleLength\.toFixed\(1\)\}s/);
 assert.match(js,/left=clamp\(\(g\.anchor-g\.sourceStart\)\/selectedSourceLength/);
 assert.match(js,/width=clamp\(g\.sourceSpan\/selectedSourceLength/);
 assert.match(js,/overlay\.style\.width=\(width\*100\)/);
 assert.match(css,/\.inlineEditor\.polyLongMaterial \.polyPhysicalWindow/);
});
test('physical window moves without mutating Source Edit selection; keyboard and pointer controls available',()=>{
 const code=js.slice(js.indexOf('function drawPhysicalSourceWindow('),js.indexOf('// RC180bs correction: ALT+END is primary;'));
 assert.match(code,/physicalWindowStart=clamp\(next,g\.sourceStart,maximum\)/);
 assert.doesNotMatch(code,/tr\.sourceStart\s*=|tr\.sourceEnd\s*=/);
 assert.match(code,/pointermove/);assert.match(code,/ArrowLeft/);assert.match(code,/ArrowRight/);
 assert.match(code,/commitLoopRegionEdit\(\(\)=>\{\},\[i\]\)/);
 assert.match(code,/aria-valuetext/);
});
