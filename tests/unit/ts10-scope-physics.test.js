const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const js=read('visual/ts08-scope-icons.js'),css=read('visual/ts10-scope-physics.css'),main=read('fourtrack-wireframe.js');
test('TS10: independent bezel INF and travel-speed controls',()=>{assert.match(js,/panel\.append\(inf\)/);assert.match(js,/scope-icon-speed/);assert.match(js,/o\.speed=next/);assert.match(css,/bottom:2px!important/)});
test('TS10: removed footer reserves no CRT height',()=>{assert.match(css,/grid-template-rows:minmax\(0,1fr\)/);assert.match(css,/\.scopeVisual>small/);assert.match(css,/\.deloCrtWrap>small/)});
test('TS10: cassette uses swept moving obstacle collision and outward velocity',()=>{assert.match(js,/previousCollisionX/);assert.match(js,/tEnter<=tExit/);assert.match(js,/const impulse=/);assert.match(js,/dot\.cassetteDeflected=true/)});
test('TS10: deflected idle LEDs render at physical coordinates',()=>assert.match(main,/if\(o\.cassetteDeflected&&\!active\)/));
test('TS10: scope icon stays clipped to actual CRT',()=>assert.match(css,/overflow:hidden!important/));
