const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const FX=require('../../fxlab-phase1.js');
const source=fs.readFileSync(path.join(__dirname,'../../fxlab-tap-editor.js'),'utf8');
function ui(){const sandbox={window:{DroneFXLabAccess:{},DroneFXBallPhysics:{R:.065}},setInterval(){},performance:{now:()=>0}};vm.runInNewContext(source,sandbox);return sandbox.window.DroneFXTapEditor;}
test('MD-02b caps the entire slider at precisely the former 40% speed',()=>{
 const m=ui(), old40=.02*Math.pow(50,.8);
 assert.ok(Math.abs(m.speedFromSlider(100)-old40)<1e-12);
 assert.ok(Math.abs(m.speedFromSlider(50)-.02*Math.pow(50,.4))<1e-12);
 for(let i=0;i<=100;i++){const speed=m.speedFromSlider(i);assert.ok(speed>=.02&&speed<=old40+1e-12);assert.ok(Math.abs(m.sliderFromSpeed(speed)-i)<1e-8);}
 assert.equal(m.sliderFromSpeed(4),100);
});
test('MD-02b caps legacy session speeds while preserving positions, freeze and old explicit parameters',()=>{
 const d=FX.parallelDefaults(),fx=d.effects['MULTI-DELAY'];fx.physics.speed=4;fx.physics.frozen=true;fx.physics.balls[0].x=.31;
 fx.enabled=false;fx.parameters.SPREAD=33;fx.parameters.MIX=46;
 const restored=FX.normalizeParallel(d).effects['MULTI-DELAY'];
 assert.ok(Math.abs(restored.physics.speed-.02*Math.pow(50,.8))<1e-12);
 assert.equal(restored.physics.frozen,true);assert.equal(restored.physics.balls[0].x,.31);
 assert.equal(restored.enabled,false);assert.equal(restored.parameters.SPREAD,33);assert.equal(restored.parameters.MIX,46);
});
test('MD-02b missing fields in partially populated FX state use ON/100/100 rather than older SPEC fallback',()=>{
 for(const raw of [{effects:{'MULTI-DELAY':{}}},{effects:{'MULTI-DELAY':{parameters:{TIME:63}}}},{effects:{}}]){
  const d=FX.normalizeParallel(raw).effects['MULTI-DELAY'];
  assert.equal(d.enabled,true);assert.equal(d.parameters.SPREAD,100);assert.equal(d.parameters.MIX,100);
 }
 const current=FX.parallelDefaults().effects['MULTI-DELAY'];
 assert.equal(current.enabled,true);assert.equal(current.parameters.SPREAD,100);assert.equal(current.parameters.MIX,100);
});
