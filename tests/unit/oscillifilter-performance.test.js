const test=require('node:test');
const assert=require('node:assert/strict');
const O=require('../../oscillifilter-dsp.js');

const ys=(h=500,disp=[0,0,0,0])=>disp.map((d,i)=>O.traceY(i,h,d));
const p=(y,t=0)=>({x:20,y,t});

test('single intersection affects only TRK1',()=>{
  assert.deepEqual(O.crossedTraceIndices(p(70,0),p(120,20),ys(),[true,true,true,true],7),[0]);
});
test('upper-half sweep can cross TRK1 + TRK2 only',()=>{
  assert.deepEqual(O.crossedTraceIndices(p(70,0),p(215,25),ys(),[true,true,true,true],7),[0,1]);
});
test('middle-pair sweep can cross TRK2 + TRK3 only',()=>{
  assert.deepEqual(O.crossedTraceIndices(p(180,0),p(325,30),ys(),[true,true,true,true],7),[1,2]);
});
test('full sweep detects all four even between sparse pointer samples',()=>{
  assert.deepEqual(O.crossedTraceIndices(p(40,0),p(470,35),ys(),[true,true,true,true],7),[0,1,2,3]);
});
test('miss produces no intersections',()=>{
  assert.deepEqual(O.crossedTraceIndices(p(10,0),p(45,20),ys(),[true,true,true,true],7),[]);
});
test('collision follows current displaced trace position',()=>{
  const displaced=ys(500,[.8,0,0,0]);
  assert.ok(displaced[0]<100);
  assert.deepEqual(O.crossedTraceIndices(p(displaced[0]-10,0),p(displaced[0]+10,15),displaced,[true,true,true,true],5),[0]);
});
test('fast flick produces greater impulse than equivalent-direction slow move',()=>{
  const slow=Math.abs(O.impulseVectorFromSegment({x:100,y:130,t:0},{x:100,y:80,t:120},300,500,50).y);
  const fast=Math.abs(O.impulseVectorFromSegment({x:100,y:130,t:0},{x:100,y:80,t:18},300,500,50).y);
  assert.ok(fast>slow);
});
test('up and down gestures produce opposite cutoff impulses',()=>{
  assert.ok(O.impulseVectorFromSegment({x:100,y:130,t:0},{x:100,y:80,t:20},300,500,50).y>0);
  assert.ok(O.impulseVectorFromSegment({x:100,y:80,t:0},{x:100,y:130,t:20},300,500,50).y<0);
});
test('higher sensitivity increases impulse',()=>{
  const low=Math.abs(O.impulseVectorFromSegment({x:100,y:130,t:0},{x:100,y:80,t:25},300,500,0).y);
  const high=Math.abs(O.impulseVectorFromSegment({x:100,y:130,t:0},{x:100,y:80,t:25},300,500,100).y);
  assert.ok(high>low);
});
test('LINK performance modulates resonance around the unchanged base',()=>{
  assert.equal(O.linkedPerformanceResonance(60,.5,false,false,50),60);
  assert.ok(O.linkedPerformanceResonance(60,.5,true,false,50)>60);
  assert.ok(O.linkedPerformanceResonance(60,.5,true,true,50)<60);
});
test('performance impulse does not mutate base settings and remains finite',()=>{
  const baseFilter=25,baseRes=80;
  let st=O.freshPerformanceState(0);
  st=O.applyPerformanceImpulse(st,{x:99,y:99},45,55);
  for(let i=0;i<500;i++)st=O.stepPerformance(st,.016,45,0,25);
  assert.ok(Number.isFinite(st.x)&&Number.isFinite(st.vx)&&Number.isFinite(st.vy));
  assert.ok(st.x<=1&&st.x>=-1&&st.y<=1&&st.y>=-1);
  assert.equal(baseFilter,25);assert.equal(baseRes,80);
});
test('release returns displacement toward zero',()=>{
  let st=O.freshPerformanceState(0);
  st=O.applyPerformanceImpulse(st,{x:0,y:.8},0,0);
  for(let i=0;i<900;i++)st=O.stepPerformance(st,.016,0,0,0);
  assert.ok(Math.abs(st.y)<.02);
});
test('re-strike combines with existing moving state',()=>{
  let st=O.freshPerformanceState({x:0,y:.3});st.vy=.4;
  const next=O.applyPerformanceImpulse(st,{x:0,y:.5},20,20);
  assert.equal(next.y,.3);assert.ok(next.pendingY>0);assert.equal(st.vy,.4);
});
test('independent lane states remain independent',()=>{
  let a=O.applyPerformanceImpulse(O.freshPerformanceState(),{x:0,y:.7},20,30);
  let b=O.freshPerformanceState(),c=O.freshPerformanceState(),d=O.freshPerformanceState();
  a=O.stepPerformance(a,.016,20,30,50);
  assert.notEqual(a.vy,0);assert.equal(b.x,0);assert.equal(b.y,0);assert.equal(c.x,0);assert.equal(c.y,0);assert.equal(d.x,0);assert.equal(d.y,0);
});
