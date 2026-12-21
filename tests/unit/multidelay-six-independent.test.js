const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Lab=require('../../fxlab-phase1.js');
const dir=path.resolve(__dirname,'../..');
class Param {constructor(value=0){this.value=value;}cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}}
class Node {constructor(kind){this.kind=kind;this.connections=[];this.gain=new Param(1);this.delayTime=new Param();this.pan=new Param();this.frequency=new Param();this.Q=new Param();}
 connect(node){this.connections.push(node);return node;}disconnect(){this.connections=[];}start(){this.started=true;}setPeriodicWave(w){this.wave=w;}}
class Context {constructor(){this.currentTime=0;this.sampleRate=48000;this.nodes=[];}
 make(k){const n=new Node(k);this.nodes.push(n);return n;}
 createGain(){return this.make('gain');}createDelay(max){const n=this.make('delay');n.maxDelay=max;return n;}
 createBiquadFilter(){return this.make('biquad');}createOscillator(){return this.make('oscillator');}
 createStereoPanner(){return this.make('stereoPanner');}createWaveShaper(){return this.make('waveshaper');}
 createChannelSplitter(){return this.make('splitter');}createChannelMerger(){return this.make('merger');}
 createPeriodicWave(){return {periodic:true};}}
test('six individual delay voices have irregular defaults, validated parameters and independent saved state',()=>{
 const a=Lab.defaults(),b=Lab.defaults();
 const voices=a.effects['MULTI-DELAY'].delays;
 assert.equal(voices.length,6);
 assert.deepEqual(voices.map(v=>v.time),[.12,.34,.75,1.4,2.8,5.2]);
 voices[2].time=7.8;voices[4].rate=.17;voices[3].level=.15;
 assert.equal(b.effects['MULTI-DELAY'].delays[2].time,.75);
 assert.deepEqual(Lab.normalize(a).effects['MULTI-DELAY'].delays,voices);
 const bad=structuredClone(a);bad.effects['MULTI-DELAY'].delays[1].time=500;
 assert.equal(Lab.normalize(bad).effects['MULTI-DELAY'].delays[1].time,8);
});
test('legacy tapes with only four delay sliders acquire six compatible stored echoes',()=>{
 const legacy={effects:{'MULTI-DELAY':{enabled:true,parameters:{TIME:42,FEEDBACK:25,SPREAD:65,MIX:48}}}};
 const state=Lab.normalize(legacy),voices=state.effects['MULTI-DELAY'].delays;
 assert.equal(voices.length,6);assert.ok(voices.every(v=>v.rate===0));
 assert.deepEqual(Lab.normalize(state).effects['MULTI-DELAY'].delays,voices);
});
test('all four labs create their own six long-capacity delay nodes and respond to independent time changes',()=>{
 const ctx=new Context(),labs=Array.from({length:4},()=>Lab.create(ctx,Lab.defaults()));
 assert.equal(ctx.nodes.filter(x=>x.kind==='delay'&&x.maxDelay===8.5).length,24);
 const current=structuredClone(labs[0].state);current.effects['MULTI-DELAY'].delays[0].time=6.7;
 labs[0].set(current);
 const delays=ctx.nodes.filter(x=>x.kind==='delay'&&x.maxDelay===8.5);
 assert.equal(delays[0].delayTime.value,Lab.particleDelaySeconds(Math.min(8,6.7*Lab.delayScale(50)),current.effects['MULTI-DELAY'].physics.balls[0],100));
 assert.equal(delays[6].delayTime.value,Lab.particleDelaySeconds(.12*Lab.delayScale(50),labs[1].state.effects['MULTI-DELAY'].physics.balls[0],100));
});
test('FX Lab window is non-modal and draggable from its header without blocking machine controls',()=>{
 const ui=fs.readFileSync(path.join(dir,'fxlab-phase1-ui.js'),'utf8');
 const css=fs.readFileSync(path.join(dir,'fxlab-phase1.css'),'utf8');
 assert.match(ui,/enableDrag\(\)/);assert.match(ui,/pointerdown/);assert.match(ui,/pointermove/);
 assert.match(ui,/aria-modal','false/);
 assert.match(css,/\.sfFxLabModal\{background:transparent!important;pointer-events:none!important\}/);
 assert.match(css,/\.sfFxLabModal \.sfFxLabEditor\{pointer-events:auto!important\}/);
});
