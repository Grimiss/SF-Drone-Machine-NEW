const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const runtime=fs.readFileSync(path.join(root,'drone-games-runtime.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'drone-games.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
test('NEW WAVE ship shares Tape Attack player height on startup and reset',()=>{
 assert.match(runtime,/player:\{x:352,y:500,w:56,h:24,speed:390\}/);
 assert.match(runtime,/player:\{x:275,y:500,w:56,h:24,speed:300\}/);
 assert.match(runtime,/g\.player\.x=274;g\.player\.y=500;/);
 assert.match(runtime,/#alienDrawPlayer\(Math\.round\(p\.x\),Math\.round\(p\.y\)\)/);
});
test('NEW WAVE visible game name is used in menu, guide and gameplay',()=>{
 assert.match(ui,/mushroom:\['NEW WAVE'/);
 assert.match(ui,/mushroom:'NEW WAVE'/);
 assert.match(css,/\.droneGameCard\.mushroom:after\{content:'NEW WAVE'/);
 assert.match(runtime,/fillText\('NEW WAVE',148,64\)/);
});
test('Tape Attack defence blocks are blue with original collision geometry untouched',()=>{
 assert.match(runtime,/for\(const cell of g\.shields\)if\(cell\.alive\)\{c\.fillStyle='#2457ff'/);
 assert.match(runtime,/#alienProjectileHitsShield\(p\)/);
});
