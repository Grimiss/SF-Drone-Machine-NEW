const test=require('node:test');
const assert=require('node:assert/strict');
const Lab=require('../../fxlab-phase1.js');
class Param {constructor(value=0){this.value=value;}cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}}
class Node {constructor(kind){this.kind=kind;this.connections=[];this.gain=new Param(1);this.delayTime=new Param();this.pan=new Param();this.frequency=new Param();this.Q=new Param();}connect(n){this.connections.push(n);return n;}disconnect(){this.connections=[];}start(){}setPeriodicWave(){}}
class Context {constructor(){this.currentTime=0;this.sampleRate=48000;this.nodes=[];}make(k){const n=new Node(k);this.nodes.push(n);return n;}createGain(){return this.make('gain');}createDelay(){return this.make('delay');}createBiquadFilter(){return this.make('biquad');}createOscillator(){return this.make('oscillator');}createStereoPanner(){return this.make('panner');}createWaveShaper(){return this.make('waveshaper');}createChannelSplitter(){return this.make('splitter');}createChannelMerger(){return this.make('merger');}createPeriodicWave(){return {};}}
test('six-voice delay boosts wet return independently of six bounded per-tap returns',()=>{
 const c=new Context(),a=Lab.defaults();a.enabled=true;a.mix=100;
 a.effects['MULTI-DELAY'].enabled=true;a.effects['MULTI-DELAY'].parameters.MIX=100;
 Lab.create(c,a);
 const wetOut=c.nodes.filter(n=>n.kind==='gain'&&n.gain.value===2.8);
 assert.equal(wetOut.length,1,'one dedicated wet-output boost per lab');
 const boost=wetOut[0],sum=c.nodes.find(n=>n.connections.includes(boost));
 assert.ok(sum,'six-tap sum drives the wet output boost');
 assert.equal(sum.connections.length,1,'tap sum drives only the audible output; return gains branch from unboosted tap amplifiers');
 const feed=c.nodes.find(n=>n.kind==='gain'&&n.connections.filter(x=>x.kind==='delay').length===6);
 assert.ok(feed,'six delay lines share a bounded input bus');
 const feedback=c.nodes.filter(n=>n.kind==='gain'&&n.connections.includes(feed)&&Math.abs(n.gain.value-(.55*.25))<1e-12);
 assert.equal(feedback.length,6,'six individual bounded return gains preserve the original default coefficient');
 assert.equal(boost.connections.length,1,'wet boost has no path feeding back into delay sum');
 assert.equal(c.nodes.filter(n=>n.kind==='delay'&&n.delayTime.value>0).length>=6,true);
});
test('wet-output boost is independent for all four FX Labs',()=>{
 const c=new Context();for(let i=0;i<4;i++)Lab.create(c,Lab.defaults());
 assert.equal(c.nodes.filter(n=>n.kind==='gain'&&n.gain.value===2.8).length,4);
});
