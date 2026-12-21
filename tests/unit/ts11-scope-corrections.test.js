const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const js=read('visual/ts08-scope-icons.js'),css=read('visual/ts11-scope-corrections.css'),main=read('fourtrack-wireframe.js');
test('TS11: independent bezel controls shifted right and up',()=>{assert.match(css,/bottom:5px!important/);assert.match(css,/left:22px!important/);assert.match(css,/left:74px!important/)});
test('TS11: travel speed supports 2 percent without a zero or stopping threshold',()=>{assert.match(js,/min="2" max="200"/);assert.match(js,/Math\.max\(\.02,o\.speed\)/);assert.doesNotMatch(js,/<output>100%<\/output>/)});
test('TS11: reel enlarged and glowing, cassette has no white outline',()=>{assert.match(css,/width:36px;height:36px/);assert.match(css,/drop-shadow/);assert.match(js,/stroke="none"/)});
test('TS11: FILTOSCILL waveforms overscan both horizontal edges',()=>{assert.match(main,/px=-r\.width;px<r\.width\*2/);assert.match(main,/if\(!signal\)continue/)});
test('TS11: only active DELOMETER LEDs render and collide',()=>{assert.match(main,/if\(!active\)continue/);assert.match(js,/!dot\|\|!dot\.active/)});
test('TS11: active filter impulse is restricted to active AUX-fed tracks',()=>assert.match(js,/__scopeAuxActive\?\.\(i,1\)/));
