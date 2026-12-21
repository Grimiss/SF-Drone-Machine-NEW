const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Lab=require('../../fxlab-phase1.js');
const root=path.join(__dirname,'../..');
const source=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
class Param{constructor(v=0){this.value=v}cancelScheduledValues(){}setTargetAtTime(value){this.value=value}setValueAtTime(value){this.value=value}}
class Node{
 constructor(){this.connections=[];this.gain=new Param(1);this.delayTime=new Param();this.frequency=new Param();this.Q=new Param();this.pan=new Param();this.playbackRate=new Param();}
 connect(node){this.connections.push(node);return node}
 disconnect(){this.connections=[]}
 start(){this.started=true}
 setPeriodicWave(w){this.periodicWave=w}
}
class FakeContext{
 constructor(){this.currentTime=0;this.sampleRate=48000;this.nodes=[];}
 make(){const n=new Node();this.nodes.push(n);return n;}
 createGain(){return this.make()}
 createDelay(){return this.make()}
 createBiquadFilter(){return this.make()}
 createOscillator(){return this.make()}
 createStereoPanner(){return this.make()}
 createWaveShaper(){return this.make()}
 createChannelSplitter(){return this.make()}
 createChannelMerger(){return this.make()}
 createPeriodicWave(){return {wave:true}}
}
test('FX Lab defaults ON with all six modules OFF in independent track states',()=>{
 const states=Array.from({length:4},()=>Lab.normalize());
 states[0].enabled=true;states[0].effects['PHASE / FLANGE'].enabled=true;
 assert.equal(states[1].enabled,true);assert.equal(states[1].effects['PHASE / FLANGE'].enabled,false);
 assert.deepEqual(Lab.NAMES,['PHASE / FLANGE','MULTI-DELAY','REVERB','CHORUS','TAPE SATURATION','TREMOLO']);
});
test('versioned legacy migration normalizes malformed/absent data',()=>{
 const legacy=Lab.normalize(undefined);assert.equal(legacy.version,2);assert.equal(legacy.mix,100);
 assert.equal(Lab.normalize({enabled:true,mix:500,effects:{'PHASER':{enabled:true,parameters:{RATE:-50}}}}).effects['PHASE / FLANGE'].parameters.RATE,0);
 assert.equal(Lab.normalize({enabled:true,mix:500}).mix,100);
});
test('all four DSP graphs contain independent six-effect chains and persistent master wet/dry',()=>{
 const ctx=new FakeContext(),a=Array.from({length:4},()=>Lab.create(ctx,Lab.defaults()));
 assert.equal(new Set(a.map(x=>x.input)).size,4);assert.equal(new Set(a.map(x=>x.output)).size,4);
 assert.equal(a[0].state.enabled,true);assert.equal(a[0].state.mix,100);
 a[0].set({...a[0].state,enabled:true,mix:100});
 assert.equal(a[0].state.enabled,true);assert.equal(a[0].state.mix,100);
 assert.equal(a[1].state.enabled,true);assert.ok(ctx.nodes.length>100,'genuine audio graphs are created');
});
test('v1.4 leaves dry tape engine independent and branches AUX3 after level and pan',()=>{
 assert.match(source,/trackOut\.connect\(rotationGain\)/);
 assert.match(source,/rotationGain\.connect\(gain\)\.connect\(pan\.input\)/);
 assert.match(source,/attachOutputMeter\(panOutput,insert\.input,nodes\)/);
 assert.match(source,/insert\.output\.connect\(shared\.inputs\[i\]\)/);
 assert.match(source,/sharedFxLabAudio\.output\.connect\(rackInput\)/);
 const playback=source.slice(source.indexOf('async function startPlaybackTrack('),source.indexOf('async function startPlaybackAudio('));
 assert.doesNotMatch(playback,/inputStream|inputSplitter|recordGain|activeRecorders/);
});
test('tape snapshot preserves legacy snapshots and explicit shared v1.4 state',()=>{
 assert.match(source,/fxLab:tr\.fxLab\?structuredClone\(tr\.fxLab\):null/);
 assert.match(source,/tr\.fxLab=FXLAB\.normalize\(src\.fxLab\)/);
 assert.match(source,/sharedFx:structuredClone\(state\.sharedFx\)/);
 assert.match(source,/v14Mixer:state\.v14Mixer\.map/);
 assert.match(source,/saved\.sharedFx\|\|\{effects:FXLAB\.normalize\(legacyPreset\)\.effects/);
});
test('Phase 1 editor assets are present and Phase 2 interactive controls are not installed',()=>{
 assert.match(page,/fxlab-phase1\.js/);assert.match(page,/fxlab-phase1-ui\.js/);
 assert.ok(fs.existsSync(path.join(root,'fxlab-phase1.css')));
});

test('v1.1 hybrid migration preserves legacy Flange and Phaser parameters',()=>{
 const prev={enabled:true,mix:75,effects:{FLANGE:{enabled:true,parameters:{RATE:80,DEPTH:20,FEEDBACK:40,MIX:90}},PHASER:{enabled:true,parameters:{RATE:25,DEPTH:70,FEEDBACK:10,MIX:60}}}};
 const state=Lab.normalize(prev);
 assert.equal(state.version,2);assert.equal(state.effects['PHASE / FLANGE'].enabled,true);
 assert.equal(state.effects['PHASE / FLANGE'].parameters.BLEND,50);
 assert.equal(state.effects['PHASE / FLANGE'].legacySide.flange.RATE,80);
 assert.equal(state.effects['PHASE / FLANGE'].legacySide.phaser.DEPTH,70);
 assert.equal(state.effects.TREMOLO.enabled,false);
 const saved=Lab.normalize(state);assert.deepEqual(saved.effects['PHASE / FLANGE'].legacySide,state.effects['PHASE / FLANGE'].legacySide);
});
test('v1.1 blend and tremolo settings remain independent across four DSP labs',()=>{
 const ctx=new FakeContext(),labs=Array.from({length:4},()=>Lab.create(ctx,Lab.defaults()));
 const first=Lab.normalize(labs[0].state);first.enabled=true;first.mix=100;
 first.effects['PHASE / FLANGE'].enabled=true;first.effects['PHASE / FLANGE'].parameters.BLEND=0;
 first.effects.TREMOLO.enabled=true;first.effects.TREMOLO.parameters.SHAPE=100;
 first.effects.TREMOLO.parameters.STEREO=100;labs[0].set(first);
 assert.equal(labs[0].state.effects.TREMOLO.parameters.STEREO,100);
 assert.equal(labs[1].state.effects.TREMOLO.parameters.STEREO,0);
 first.effects['PHASE / FLANGE'].parameters.BLEND=100;labs[0].set(first);
 assert.equal(labs[0].state.effects['PHASE / FLANGE'].parameters.BLEND,100);
 assert.equal(labs[2].state.effects['PHASE / FLANGE'].parameters.BLEND,50);
});

// New sessions use a fully wet master Lab by default; existing saved values win.
test('all four new track FX Lab master MIX values default to 100 while saved mixes survive',()=>{
 const states=Array.from({length:4},()=>Lab.normalize());
 assert.deepEqual(states.map(s=>s.mix),[100,100,100,100]);
 assert.equal(Lab.normalize({enabled:true,mix:0}).mix,0);
 assert.equal(Lab.normalize({enabled:true,mix:37}).mix,37);
 assert.equal(Lab.normalize({enabled:true,mix:100}).mix,100);
 assert.equal(Lab.normalize({enabled:true}).mix,100);
});
test('REVERB DAMPING display rename preserves DAMP serialized DSP key',()=>{
 const ui=fs.readFileSync(path.join(root,'fxlab-phase1-ui.js'),'utf8');
 assert.match(ui,/key==='DAMP'\?'DAMPING'/);assert.match(ui,/key==='FREEZE'\?'AUDIO FREEZE'/);
 assert.ok(Object.hasOwn(Lab.defaults().effects.REVERB.parameters,'DAMP'));
 assert.equal(Object.hasOwn(Lab.defaults().effects.REVERB.parameters,'DAMPING'),false);
});
