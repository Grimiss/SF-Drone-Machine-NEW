const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const FX=require('../../fxlab-phase1.js');
const wire=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
class Param{constructor(v=0){this.value=v;this.writes=[];}cancelScheduledValues(){}setTargetAtTime(v){this.value=v;this.writes.push(v);}setValueAtTime(v){this.value=v;this.writes.push(v);}}
class Node{constructor(kind='gain'){this.kind=kind;this.connections=[];this.gain=new Param(1);this.frequency=new Param();this.delayTime=new Param();this.pan=new Param();this.Q=new Param();this.threshold=new Param();this.ratio=new Param();this.knee=new Param();this.attack=new Param();this.release=new Param();}connect(n){this.connections.push(n);return n;}disconnect(){}start(){}setPeriodicWave(){}getFloatTimeDomainData(b){b.fill(0)}}
class Context{constructor(){this.currentTime=0;this.sampleRate=48000;this.nodes=[];this.destination=new Node('destination')}make(kind){const n=new Node(kind);this.nodes.push(n);return n;}createGain(){return this.make('gain')}createOscillator(){return this.make('osc')}createDelay(){return this.make('delay')}createBiquadFilter(){return this.make('filter')}createStereoPanner(){return this.make('pan')}createWaveShaper(){return this.make('shaper')}createChannelSplitter(){return this.make('split')}createChannelMerger(){return this.make('merge')}createDynamicsCompressor(){return this.make('compressor')}createPeriodicWave(){return {}}createAnalyser(){const n=this.make('analyser');n.fftSize=1024;return n;}}
function setup(){const ctx=new Context(),lab=FX.createParallel(ctx);return {ctx,lab,delays:ctx.nodes.filter(n=>n.kind==='delay'&&n.delayTime.writes.length>0),pans:ctx.nodes.filter(n=>n.kind==='pan')};}
test('MD02 factory starts Multi-Delay ON, spread and mix 100, without replacing explicit saved OFF',()=>{
 const d=FX.parallelDefaults();assert.equal(d.effects['MULTI-DELAY'].enabled,true);
 assert.equal(d.effects['MULTI-DELAY'].parameters.MIX,100);assert.equal(d.effects['MULTI-DELAY'].parameters.SPREAD,100);
 d.effects['MULTI-DELAY'].enabled=false;d.effects['MULTI-DELAY'].parameters.MIX=27;
 assert.equal(FX.normalizeParallel(d).effects['MULTI-DELAY'].enabled,false);
 assert.equal(FX.normalizeParallel(d).effects['MULTI-DELAY'].parameters.MIX,27);
 assert.match(wire,/hasExplicitSharedFx\?state\.sharedFx:FXLAB\.parallelDefaults\(TRACK_COUNT\)/);
 assert.match(wire,/if\(!hasExplicitSharedFx\)\{state\.sharedFx\.aux3\.fill\(60,0,8\);state\.sharedFx\.aux3\[8\]=0;\}/);
});
test('MD02 independently moving particles produce bounded, audible delay-time variation',()=>{
 const {ctx,lab}=setup();let d=FX.normalizeParallel(lab.state);
 const before=ctx.nodes.filter(n=>n.kind==='delay'&&n.delayTime.writes.length>0).map(n=>n.delayTime.value);
 const balls=d.effects['MULTI-DELAY'].physics.balls;
 for(const b of balls){b.x=.065;b.y=.065;}
 lab.set(d);
 const left=ctx.nodes.filter(n=>n.kind==='delay'&&n.delayTime.writes.length>0).map(n=>n.delayTime.value);
 for(const b of balls){b.x=.935;b.y=.935;}
 lab.set(d);
 const right=ctx.nodes.filter(n=>n.kind==='delay'&&n.delayTime.writes.length>0).map(n=>n.delayTime.value);
 assert.ok(right.some((v,i)=>v>left[i]+.02),'the XY movement must actually reach delayTime');
 assert.ok(right.every(x=>Number.isFinite(x)&&x>=0&&x<=8));
 assert.ok(before.some(x=>x>.05));
});
test('MD02 real-time drive updates delay time but never rewires feedback',()=>{
 const {ctx,lab}=setup();
 const all=ctx.nodes.filter(n=>n.kind==='delay');
 const values=all.map(n=>n.delayTime.value);
 const state=FX.normalizeParallel(lab.state);const voices=state.effects['MULTI-DELAY'].delays;
 const f=voices.map((v,i)=>({...v,pan:.9,feedback:95,x:.935,y:.93}));
 lab.driveDelay(f);
 const changed=all.map(n=>n.delayTime.value);
 assert.ok(changed.some((n,i)=>Math.abs(n-values[i])>.001),'live movement reaches audio delay nodes');
 assert.equal(ctx.nodes.filter(n=>n.kind==='delay').length,all.length,'no new delay nodes for movement');
 assert.deepEqual(Object.values(lab.routing||{}),[]);
});
test('MD02 SPREAD is meaningful stereo width and disables time movement at zero',()=>{
 assert.equal(FX.particlePan(.9,0),0);assert.equal(FX.particlePan(.9,100),.9);
 const ball={x:.935,y:.935};assert.equal(FX.particleDelaySeconds(1.2,ball,0),1.2);
 assert.ok(FX.particleDelaySeconds(1.2,ball,100)>1.2);
 assert.ok(FX.particleDelaySeconds(1.2,{x:.065,y:.065},100)<1.2);
});
test('MD02 particle timing stays in physical delay buffer limits and does not change tap base times or physics state',()=>{
 const d=FX.parallelDefaults(),copy=JSON.stringify(d),balls=d.effects['MULTI-DELAY'].physics.balls;
 for(const b of balls)for(const pct of [0,50,100])for(const base of [.05,.25,2,8]){
  const value=FX.particleDelaySeconds(base,b,pct);assert.ok(value>=.05&&value<=8);
 }
 assert.equal(JSON.stringify(d),copy);
});
