const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Lab=require('../../fxlab-phase1.js');
class Param {constructor(value=0){this.value=value}cancelScheduledValues(){}setTargetAtTime(value){this.value=value}setValueAtTime(value){this.value=value}}
class FakeNode {
 constructor(){this.connections=[];this.gain=new Param();this.pan=new Param();this.frequency=new Param();this.delayTime=new Param();this.Q=new Param()}
 connect(other){this.connections.push(other);return other}
 disconnect(){this.connections=[]}
 start(){}setPeriodicWave(){}
}
class FakeContext {
 constructor(){this.currentTime=0;this.sampleRate=48000}
 createGain(){return new FakeNode()}
 createDelay(){return new FakeNode()}
 createOscillator(){return new FakeNode()}
 createBiquadFilter(){return new FakeNode()}
 createStereoPanner(){return new FakeNode()}
 createWaveShaper(){return new FakeNode()}
 createChannelSplitter(){return new FakeNode()}
 createChannelMerger(){return new FakeNode()}
 createDynamicsCompressor(){return new FakeNode()}
 createPeriodicWave(){return {}}
}
test('master OFF bypasses all wet tails and the output fader at unity while preserving settings',()=>{
 const ctx=new FakeContext(),initial=Lab.defaults();
 initial.enabled=true;initial.mix=85;initial.outputLevelDb=6;
 initial.effects.REVERB.enabled=true;
 const lab=Lab.create(ctx,initial);
 const all=lab.input.connections;
 const dry=all[0],wetGate=all[1],bypass=all[2];
 assert.equal(wetGate.gain.value,1);
 assert.ok(Math.abs(dry.gain.value-.15)<1e-10);
 assert.equal(bypass.gain.value,0);
 const stopped=Lab.normalize(lab.state);stopped.enabled=false;lab.set(stopped);
 assert.equal(wetGate.gain.value,0);
 assert.equal(bypass.gain.value,1,'a separate direct bypass has unity gain');
 assert.ok(wetGate.connections.length>0,'the chain exists but is hidden by master bypass');
 assert.equal(lab.state.outputLevelDb,6,'fader setting is stored while bypassed');
 assert.equal(lab.state.effects.REVERB.enabled,true);
});
test('effect OFF gates new input independently and retains prior wet-tail mix',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../../fxlab-phase1.js'),'utf8');
 assert.match(src,/input\.connect\(send\)/);
 assert.match(src,/smooth\(send\.gain,enabled\?1:0,ctx/);
 assert.match(src,/smooth\(wet\.gain,enabled\?m:lastWet,ctx/);
 assert.match(src,/if\(enabled\)lastWet=m/);
});
test('shared parallel FX Lab output stays connected after playback stops for natural tails',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
 assert.match(src,/sharedFxLabAudio\.output\.connect\(rackInput\)/);
 assert.match(src,/function continueFxLabTail\(i\)/);
 assert.match(src,/function stopPlaybackTrack\(i\)/);
 assert.doesNotMatch(src,/sharedFxLabAudio\.output\.disconnect\(\)/);
 const stop=src.slice(src.indexOf('function stopPlaybackTrack(i)'),src.indexOf('function stopPlaybackAudio()'));
 assert.match(stop,/continueFxLabTail\(i\)/);
});
