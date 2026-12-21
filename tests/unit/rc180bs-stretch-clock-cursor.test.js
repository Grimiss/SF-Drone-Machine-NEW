'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../../style.css'),'utf8');
test('ALT+END clock is decorative and does not capture pointer events',()=>{
 assert.match(js,/stretchClock\.setAttribute\('aria-hidden','true'\)/);
 assert.match(css,/\.sourceStretchClock\{[^}]*pointer-events:none/);
});
test('clock appears only for ALT hover on END or active stretch drag',()=>{
 assert.match(js,/drag\?\.kind==='stretch'\|\|\(!drag&&!stretchClockDismissed&&tosEditTrack===i&&hoverEnd&&altHeld&&/);
 assert.match(js,/end\.addEventListener\('pointerenter'/);
 assert.match(js,/window\.addEventListener\('keydown',e=>\{if\(e\.key==='Alt'&&!e\.repeat\)/);
});
test('clock follows pointer while editor has pointer capture',()=>{
 assert.match(js,/lastPointer\.x-r\.left\+12/);
 assert.match(js,/lastPointer\.y-r\.top-22/);
 assert.match(js,/ed\.setPointerCapture\?\.\(e\.pointerId\);refreshStretchClock\(e\)/);
 assert.match(js,/refreshStretchClock\(e\);drawInlineSourceEditor\(\)/);
});
test('clock stops following after drag completion or cancellation',()=>{
 assert.match(js,/ed\.releasePointerCapture\?\.\(e\.pointerId\)\}catch\{\};refreshStretchClock\(e\)/);
 assert.match(js,/hoverEnd=false;stretchClockDismissed=true;refreshStretchClock\(\);drawInlineSourceEditor\(\)/);
});

test('clock is explicitly hidden on init and after pointer release',()=>{
 assert.match(js,/stretchClock\.hidden=true/);
 assert.match(js,/stretchClock\.hidden=!active/);
 assert.match(js,/stretchClockDismissed=true;hoverEnd=false;try\{ed\.releasePointerCapture/);
 assert.match(css,/\.sourceStretchClock\[hidden\][^{]*\{display:none!important\}/);
});
test('ALT release and focus loss clear stale hover affordance',()=>{
 assert.match(js,/if\(e\.key==='Alt'\)\{altHeld=false;stretchClockDismissed=false;refreshStretchClock\(\)\}/);
 assert.match(js,/window\.addEventListener\('blur',\(\)=>\{altHeld=false;hoverEnd=false;/);
});
