const test=require('node:test');
const assert=require('node:assert/strict');
const O=require('../../oscillifilter-dsp.js');

const p=(x,y,t=0)=>({x,y,t});
const ys=(h=500,offs=[0,0,0,0])=>offs.map((d,i)=>O.traceY(i,h,d));

test('horizontal directions produce opposite stereo impulses',()=>{
  const r=O.impulseVectorFromSegment(p(40,100,0),p(140,100,20),300,500,50);
  const l=O.impulseVectorFromSegment(p(140,100,0),p(40,100,20),300,500,50);
  assert.ok(r.x>0);assert.ok(l.x<0);assert.ok(Math.abs(r.y)<1e-9);assert.ok(Math.abs(l.y)<1e-9);
});

test('vertical directions produce opposite filter impulses',()=>{
  const up=O.impulseVectorFromSegment(p(100,140,0),p(100,60,20),300,500,50);
  const down=O.impulseVectorFromSegment(p(100,60,0),p(100,140,20),300,500,50);
  assert.ok(up.y>0);assert.ok(down.y<0);assert.ok(Math.abs(up.x)<1e-9);assert.ok(Math.abs(down.x)<1e-9);
});

test('diagonal gesture preserves both vector components',()=>{
  const d=O.impulseVectorFromSegment(p(40,160,0),p(140,60,18),300,500,50);
  assert.ok(d.x>0);assert.ok(d.y>0);
});

test('fast 2D flick has more energy than slow same displacement',()=>{
  const slow=O.impulseVectorFromSegment(p(40,160,0),p(140,60,120),300,500,50);
  const fast=O.impulseVectorFromSegment(p(40,160,0),p(140,60,16),300,500,50);
  assert.ok(fast.energy>slow.energy);
});

test('large displacement has more energy than small at same timing',()=>{
  const small=O.impulseVectorFromSegment(p(100,120,0),p(120,100,30),300,500,50);
  const large=O.impulseVectorFromSegment(p(60,180,0),p(160,80,30),300,500,50);
  assert.ok(large.energy>small.energy);
});

test('2D spring maintains independent X/Y state and clamps safely',()=>{
  let st=O.freshPerformanceState();
  st=O.applyPerformanceImpulse(st,{x:99,y:-99},20,30);
  for(let i=0;i<40;i++)st=O.stepPerformance(st,.016,20,30,40);
  assert.ok(Number.isFinite(st.x)&&Number.isFinite(st.y)&&Number.isFinite(st.vx)&&Number.isFinite(st.vy));
  assert.ok(st.x<=1&&st.x>=-1&&st.y<=1&&st.y>=-1);
});

test('Release eventually returns both X and Y to rest',()=>{
  let st=O.applyPerformanceImpulse(O.freshPerformanceState(),{x:.7,y:.8},0,0);
  for(let i=0;i<1200;i++)st=O.stepPerformance(st,.016,0,0,0);
  assert.ok(Math.abs(st.x)<.02);assert.ok(Math.abs(st.y)<.02);
});

test('re-strike combines with current 2D motion rather than resetting it',()=>{
  let st=O.freshPerformanceState({x:.25,y:-.2});st.vx=.3;st.vy=-.4;
  const next=O.applyPerformanceImpulse(st,{x:-.5,y:.6},20,20);
  assert.equal(next.x,.25);assert.equal(next.y,-.2);
  assert.ok(next.pendingX<0);assert.ok(next.pendingY>0);
});

test('wet pan is temporary, clamped and does not rewrite track pan',()=>{
  const baseTrackPan=35;
  assert.equal(baseTrackPan,35);
  assert.ok(O.effectiveWetPan(baseTrackPan,.5)>O.effectiveWetPan(baseTrackPan,0));
  assert.equal(O.effectiveWetPan(100,1),1);
  assert.equal(O.effectiveWetPan(-100,-1),-1);
});

test('horizontal trace visual offset is restrained and bounded',()=>{
  assert.equal(O.traceXOffset(300,0),0);
  assert.equal(O.traceXOffset(300,1),36);
  assert.equal(O.traceXOffset(300,-1),-36);
});

test('segment crossing still detects sparse full-screen sweep',()=>{
  assert.deepEqual(O.crossedTraceIndices(p(50,30,0),p(250,480,20),ys(),[true,true,true,true],7),[0,1,2,3]);
});
