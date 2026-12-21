const test=require('node:test');
const assert=require('node:assert/strict');
const D=require('../../delometer-engine.js');

test('head position continuously maps short to long delay with safe bounds',()=>{
  const a=D.headToDelay(0,50),b=D.headToDelay(.5,50),c=D.headToDelay(1,50);
  assert.ok(a<b&&b<c);assert.ok(a>=.025&&c<=1.95);
});
test('higher Delometer SPEED shortens effective delay for same head distance',()=>{
  assert.ok(D.headToDelay(.7,90)<D.headToDelay(.7,10));
});
test('feedback mapping is bounded below runaway',()=>{
  assert.equal(D.feedbackGain(0),0);assert.ok(D.feedbackGain(100)<=.89);assert.ok(D.feedbackGain(80)<D.feedbackGain(100));
});
test('modulation amount changes real delay modulation depth',()=>{
  assert.equal(D.modulationParams(0,50).depth,0);assert.ok(D.modulationParams(80,50).depth>0);
});
test('NEW OLD DEGRADED are distinct and increasingly damaged',()=>{
  const n=D.conditionParams('NEW'),o=D.conditionParams('OLD'),g=D.conditionParams('DEGRADED');
  assert.ok(n.cutoff>o.cutoff&&o.cutoff>g.cutoff);assert.ok(n.drive<o.drive&&o.drive<g.drive);
});
test('silent AUX2 signal does not activate a dot',()=>{
  assert.equal(D.isActive(1,0,0),false);assert.equal(D.isActive(0,1,1),false);assert.equal(D.isActive(.5,.01,0),true);
});
test('audio envelope rises quickly and falls smoothly',()=>{
  const up=D.envelope(0,1,.016),down=D.envelope(up,0,.016);assert.ok(up>0);assert.ok(down<up&&down>0);
});
test('boundary collision keeps dot inside CRT and reflects velocity',()=>{
  let o=D.freshDot();o.x=.97;o.vx=1;o.active=true;o=D.stepDot(o,.05,{env:0,targetX:.9,targetY:.5,phase:0});
  assert.ok(o.x<=.965);assert.ok(o.vx<=0);
});
test('LED collision resolves overlap and prevents energy explosion',()=>{
  const a={...D.freshDot(0),x:.5,y:.5,vx:.4,vy:0},b={...D.freshDot(1),x:.53,y:.5,vx:-.4,vy:0};
  const [A,B]=D.resolveCollision(a,b);assert.ok(Math.hypot(B.x-A.x,B.y-A.y)>=.071);assert.ok(Math.hypot(A.vx,A.vy)<=1.65);assert.ok(Math.hypot(B.vx,B.vy)<=1.65);
});
test('INF reduces restoring/damping while retaining hard bounds',()=>{
  let n={...D.freshDot(),x:.8,vx:.7},inf={...n};
  for(let i=0;i<30;i++){n=D.stepDot(n,.016,{targetX:.5,targetY:.5,inf:false});inf=D.stepDot(inf,.016,{targetX:.5,targetY:.5,inf:true})}
  assert.ok(Math.abs(inf.vx)>=Math.abs(n.vx));assert.ok(inf.x>=.035&&inf.x<=.965);
});
test('comet trail history is bounded and old points expire',()=>{
  let t=[];for(let i=0;i<100;i++)t=D.pushTrail(t,{x:i/100,y:.5,t:i*20},12);assert.ok(t.length<=12);
  t=D.trimTrail(t,5000,200,12);assert.equal(t.length,0);
});
test('newest comet segments are brighter than old ones',()=>{
  assert.ok(D.trailAlpha(9,10,50)>D.trailAlpha(1,10,50));
});
test('robust pointer velocity distinguishes slow release from fast flick',()=>{
  const slow=D.pointerVelocity([{x:0,y:0,t:0},{x:100,y:0,t:160}],200,100);
  const fast=D.pointerVelocity([{x:0,y:0,t:0},{x:100,y:0,t:25}],200,100);
  assert.ok(Math.abs(fast.vx)>Math.abs(slow.vx));
});
test('performance interpolation is continuous and bounded by stored events',()=>{
  const e=[{t:0,head:.2},{t:1000,head:.8}];const v=D.perfSample(e,500,'head');assert.ok(v>.49&&v<.51);
  assert.equal(D.perfSample(e,2000,'head'),.8);
});
