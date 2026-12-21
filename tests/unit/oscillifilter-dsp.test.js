const test=require('node:test');
const assert=require('node:assert/strict');
const O=require('../../oscillifilter-dsp.js');

test('Oscillifilter exposes exactly the four intended filter models',()=>{
  assert.deepEqual(O.MODELS,['SCAN','VECTOR','CLIP','SWEEP']);
});
test('LINK maps cutoff to resonance and INVERT reverses that relationship',()=>{
  assert.equal(O.linkedResonance(25,80,true,false),25);
  assert.equal(O.linkedResonance(25,80,true,true),75);
  assert.equal(O.linkedResonance(25,80,false,true),80);
});
test('filter blend has transparent bypass and progressive equal-power wet blend',()=>{
  assert.deepEqual(O.blendGains(100,false),{dry:1,wet:0});
  const m=O.blendGains(50,true);assert.ok(m.dry>.7&&m.wet>.7);
  assert.ok(O.blendGains(100,true).wet>.999);
});
test('gesture movement changes cutoff while remaining clamped',()=>{
  const base=O.cutoffHz(50,0,50),up=O.cutoffHz(50,1,50),down=O.cutoffHz(50,-1,50);
  assert.ok(up>base&&base>down);assert.ok(up<=18000&&down>=40);
});
test('SCAN/VECTOR/CLIP/SWEEP retain distinct mature characteristics',()=>{
  const vals=O.MODELS.map(m=>O.modelParams(m,80));
  assert.equal(vals[0].comp,.72);assert.equal(vals[1].comp,.96);assert.equal(vals[2].comp,.32);assert.equal(vals[3].comp,1);
  assert.ok(vals[2].drive>vals[0].drive);
});
test('CLIP is explicitly gain-compensated',()=>{assert.ok(O.modelParams('CLIP',80).comp<.5)});
test('Attack/Time/Release mappings are monotonic and bounded',()=>{
  assert.ok(O.attackSeconds(100)>O.attackSeconds(0));
  assert.ok(O.timeSeconds(100)>O.timeSeconds(0));
  assert.ok(O.releaseSeconds(100)>O.releaseSeconds(0));
});
test('Sensitivity increases gesture response',()=>{
  assert.ok(Math.abs(O.gestureAmount(-20,200,100))>Math.abs(O.gestureAmount(-20,200,0)));
});
