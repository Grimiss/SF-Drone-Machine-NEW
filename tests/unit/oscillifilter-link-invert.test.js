const test=require('node:test');
const assert=require('node:assert/strict');
const O=require('../../oscillifilter-dsp.js');

test('manual LINK off keeps FILTER and RESONANCE independent',()=>{
  assert.deepEqual(O.manualLinkedPair(35,70,'filter',45,false,false),{filter:45,resonance:70});
  assert.deepEqual(O.manualLinkedPair(35,70,'resonance',80,false,false),{filter:35,resonance:80});
});

test('manual LINK on moves partner by same normalized delta and preserves starting offset',()=>{
  assert.deepEqual(O.manualLinkedPair(35,70,'filter',45,true,false),{filter:45,resonance:80});
  assert.deepEqual(O.manualLinkedPair(35,70,'resonance',80,true,false),{filter:45,resonance:80});
});

test('manual LINK + INVERT moves partner by opposite normalized delta',()=>{
  assert.deepEqual(O.manualLinkedPair(35,70,'filter',45,true,true),{filter:45,resonance:60});
  assert.deepEqual(O.manualLinkedPair(35,70,'resonance',80,true,true),{filter:25,resonance:80});
});

test('LINK/INVERT activation itself has no jump because values are unchanged until movement',()=>{
  const f=35,r=70;
  assert.deepEqual(O.manualLinkedPair(f,r,'filter',f,true,false),{filter:f,resonance:r});
  assert.deepEqual(O.manualLinkedPair(f,r,'resonance',r,true,true),{filter:f,resonance:r});
});

test('manual linked partner clamps at bounds without blocking manipulated control',()=>{
  assert.deepEqual(O.manualLinkedPair(95,98,'filter',100,true,false),{filter:100,resonance:100});
  assert.deepEqual(O.manualLinkedPair(5,2,'filter',0,true,false),{filter:0,resonance:0});
  assert.deepEqual(O.manualLinkedPair(95,2,'filter',100,true,true),{filter:100,resonance:0});
});

test('gesture LINK off leaves resonance exactly at base',()=>{
  assert.equal(O.linkedPerformanceResonance(70,.8,false,false,100),70);
  assert.equal(O.linkedPerformanceResonance(70,-.8,false,true,100),70);
});

test('gesture LINK follows authoritative Y state in same direction',()=>{
  assert.ok(O.linkedPerformanceResonance(50,.5,true,false,0)>50);
  assert.ok(O.linkedPerformanceResonance(50,-.5,true,false,100)<50);
});

test('gesture LINK + INVERT reverses temporary resonance direction',()=>{
  assert.ok(O.linkedPerformanceResonance(50,.5,true,true,100)<50);
  assert.ok(O.linkedPerformanceResonance(50,-.5,true,true,0)>50);
});

test('gesture linked resonance does not apply Sensitivity twice',()=>{
  const low=O.linkedPerformanceResonance(50,.5,true,false,0);
  const high=O.linkedPerformanceResonance(50,.5,true,false,100);
  assert.equal(low,high);
});

test('horizontal-only performance has no LINK resonance effect because Y state is zero',()=>{
  assert.equal(O.linkedPerformanceResonance(63,0,true,false,100),63);
  assert.equal(O.linkedPerformanceResonance(63,0,true,true,100),63);
});

test('gesture resonance is safely clamped',()=>{
  assert.equal(O.linkedPerformanceResonance(95,1,true,false,50),100);
  assert.equal(O.linkedPerformanceResonance(5,1,true,true,50),0);
});
