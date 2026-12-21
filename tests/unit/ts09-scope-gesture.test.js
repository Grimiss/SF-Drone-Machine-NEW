const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),js=fs.readFileSync(path.join(root,'visual/ts08-scope-icons.js'),'utf8'),css=fs.readFileSync(path.join(root,'visual/ts08-scopes.css'),'utf8');
test('TS09 icons begin stationary at centre',()=>{assert.match(js,/x:\.5,y:\.5,vx:0,vy:0/);assert.match(js,/launched:false/)});
test('TS09 motion only follows explicit throw',()=>{assert.match(js,/if\(!o.drag&&o.launched\)/);assert.match(js,/o.launched=Math.hypot/)});
test('TS09 separate scope INF toggles',()=>{assert.match(js,/scope-icon-inf/);assert.match(js,/o.infinite=!o.infinite/);assert.match(js,/if\(!o.infinite\)/)});
test('TS09 cassette collision excludes dot centres',()=>{assert.match(js,/offsetWidth\/2\+5/);assert.match(js,/dot.x=clamp/);assert.match(js,/dot.y=clamp/)});
test('TS09 red cassette and glow',()=>{assert.match(js,/#(?:d83b43|c9cccd)/);assert.match(css,/scope-gesture-icon.cassette/);assert.match(css,/drop-shadow/)});
