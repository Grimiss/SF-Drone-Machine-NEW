const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
test('ball-speed slider uses the complete range for slow, stable movement, never exceeding former 40%',()=>{
 const src=read('fxlab-tap-editor.js');
 const vmContext={window:{DroneFXLabAccess:{},DroneFXBallPhysics:{R:.065}},performance:{now:()=>0},Map,Math};
 vm.runInNewContext(src+'\n',vmContext);
 const helpers=vmContext.window.DroneFXTapEditor;
 const ceiling=.02*Math.pow(50,.8);
 assert(Math.abs(helpers.speedFromSlider(0)-.02)<1e-10);
 assert(Math.abs(helpers.speedFromSlider(50)-.02*Math.pow(50,.4))<1e-10);
 assert(Math.abs(helpers.speedFromSlider(100)-ceiling)<1e-10);
 for(const pct of [0,10,25,40,50,75,100])assert(Math.abs(helpers.sliderFromSpeed(helpers.speedFromSlider(pct))-pct)<1e-8);
});
test('physics-speed persistence retains values below previous 0.25x floor',()=>{
 const f=require(path.join(root,'fxlab-phase1.js'));
 const s=f.defaults();s.effects['MULTI-DELAY'].physics.speed=.035;
 assert.equal(f.normalize(s).effects['MULTI-DELAY'].physics.speed,.035);
 assert.ok(Math.abs(f.defaults().effects['MULTI-DELAY'].physics.speed-(.02*Math.pow(50,.4)))<1e-10);
});
test('comet renderer has full tapered glow/core while preserving DSP and physics',()=>{
 const src=read('fxlab-tap-editor.js');
 assert.match(src,/canvas class="sfTapTrails"/);
 assert.match(src,/history\.length>36/);
 assert.match(src,/for\(let j=1;j<history\.length;j\+\+\)/);
 assert.match(src,/ctx\.globalAlpha=0\.12\*fade/);
 assert.match(src,/ctx\.lineWidth=3\+18\*fade/);
 assert.match(src,/ctx\.lineWidth=1\.5\+10\*fade/);
 assert.match(src,/ctx\.lineWidth=0\.45\+4\.8\*fade/);
 assert.doesNotMatch(src,/createElementNS|ctx\.shadowBlur\s*=|ctx\.filter\s*=/);
 assert.match(src,/const color=colors\[i\]/);
});
