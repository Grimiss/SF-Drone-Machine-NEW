const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../../aux-routing.js');

const tr=(osc=0,extra={})=>({osc,mute:false,solo:false,...extra});

test('AUX1 zero sends contribute nothing',()=>{
  assert.deepEqual(A.sendGains([tr(0),tr(0),tr(0),tr(0)]),[0,0,0,0]);
});

test('AUX1 amount is continuously variable',()=>{
  const g=A.sendGains([tr(0),tr(25),tr(70),tr(100)]);
  assert.deepEqual(g,[0,.25,.7,1]);
});

test('AUX1 mute gates a track completely',()=>{
  assert.equal(A.sendGain(tr(100,{mute:true}),false),0);
});

test('AUX1 solo eligibility follows mixer solo state',()=>{
  const g=A.sendGains([tr(100),tr(50,{solo:true}),tr(100),tr(80)]);
  assert.deepEqual(g,[0,.5,0,0]);
});

test('multiple AUX1 sends sum with internal headroom without forced quartering',()=>{
  assert.equal(A.busPeak([1,1,1,1],[1,1,1,1]),3.4);
  assert.equal(A.busPeak([1,0,0,0],[1,0,0,0]),.85);
});

test('silent source remains silent even with AUX1 knob raised',()=>{
  assert.equal(A.busPeak([0],[1]),0);
});
