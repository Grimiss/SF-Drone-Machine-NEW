const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const FX=require('../../fxlab-phase1.js');
class Param{constructor(v=0){this.value=v;}cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}}
class AudioNode{constructor(kind='node'){this.kind=kind;this.connections=[];this.gain=new Param(1);this.frequency=new Param();this.delayTime=new Param();this.pan=new Param();this.Q=new Param();this.threshold=new Param();this.ratio=new Param();this.knee=new Param();this.attack=new Param();this.release=new Param();}
 connect(dst){this.connections.push(dst);return dst;}
 disconnect(){this.connections=[];}
 start(){}setPeriodicWave(){}
 getFloatTimeDomainData(out){for(let i=0;i<out.length;i++)out[i]=this.level||0;}
}
class Context{constructor(){this.currentTime=0;this.sampleRate=48000;this.nodes=[];this.destination=new AudioNode('destination');}
 make(k){const n=new AudioNode(k);this.nodes.push(n);return n;}
 createGain(){return this.make('gain');}createBiquadFilter(){return this.make('filter');}createDelay(){return this.make('delay');}
 createOscillator(){return this.make('oscillator');}createStereoPanner(){return this.make('pan');}createDynamicsCompressor(){return this.make('compressor');}
 createWaveShaper(){return this.make('shaper');}createChannelSplitter(){return this.make('splitter');}createChannelMerger(){return this.make('merger');}
 createPeriodicWave(){return {};}
 createAnalyser(){const n=this.make('analyser');n.fftSize=1024;n.smoothingTimeConstant=0;return n;}
}
function reach(from,to,seen=new Set()){if(from===to)return true;if(seen.has(from))return false;seen.add(from);return from.connections.some(n=>reach(n,to,seen));}
test('new sessions master ON, Multi-Delay ON, other modules OFF; explicit OFF and level persist',()=>{
 const d=FX.defaults();assert.equal(d.enabled,true);assert.equal(d.outputLevelDb,0);
 assert.equal(d.effects['MULTI-DELAY'].enabled,true);assert.ok(FX.NAMES.filter(n=>n!=='MULTI-DELAY').every(n=>!d.effects[n].enabled));
 assert.equal(FX.normalize({enabled:false,outputLevelDb:-6}).enabled,false);
 assert.equal(FX.normalize({enabled:false,outputLevelDb:-6}).outputLevelDb,-6);
 assert.equal(FX.normalize({mix:42}).enabled,true);
 assert.equal(FX.normalize({enabled:true}).outputLevelDb,0);
});
test('fader maps -infinity, -6, unity and +6 dB to correct gains',()=>{
 assert.equal(FX.outputGain(-60),0);assert.equal(FX.outputGain(0),1);
 assert.ok(Math.abs(FX.outputGain(-6)-.501187)<.00001);
 assert.ok(Math.abs(FX.outputGain(6)-1.99526)<.0001);
});
test('saved order is validated and survives normalization; four tracks remain independent',()=>{
 const desired=['REVERB','CHORUS','TAPE SATURATION','MULTI-DELAY','PHASE / FLANGE','TREMOLO'];
 assert.deepEqual(FX.normalize({order:desired}).order,desired);
 assert.deepEqual(FX.normalize({order:['REVERB','REVERB','MISSING']}).order,['REVERB',...FX.NAMES.filter(n=>n!=='REVERB')]);
 const ctx=new Context(),labs=Array.from({length:4},(_,i)=>FX.create(ctx,null,i));
 let s=FX.normalize(labs[0].state);s.order=desired;s.outputLevelDb=6;labs[0].set(s);
 assert.deepEqual(labs[0].state.order,desired);
 assert.equal(labs[0].state.outputLevelDb,6);
 for(let i=1;i<4;i++){assert.deepEqual(labs[i].state.order,FX.NAMES);assert.equal(labs[i].state.outputLevelDb,0);}
});
test('DSP chain follows saved order, not just card display order',()=>{
 const ctx=new Context(),lab=FX.create(ctx);
 const gate=lab.input.connections[1];
 const originalFirst=gate.connections[0];
 const s=FX.normalize(lab.state);s.order=['REVERB','CHORUS','TAPE SATURATION','PHASE / FLANGE','MULTI-DELAY','TREMOLO'];
 lab.set(s);
 assert.notEqual(gate.connections[0],originalFirst,'reordering changes actual graph connection');
 assert.equal(gate.connections.length,1,'no duplicate chain input routes');
 const afterFirst=gate.connections[0];lab.set(FX.normalize(lab.state));
 assert.equal(gate.connections[0],afterFirst,'parameter updates do not rebuild graph');
});
test('per-channel input and post-fader output analysers return measured independent peaks',()=>{
 const ctx=new Context(),lab=FX.create(ctx);
 const analyzerNodes=ctx.nodes.filter(n=>n.kind==='analyser');
 assert.equal(analyzerNodes.length,4);
 [0.1,.2,.3,1.05].forEach((v,i)=>analyzerNodes[i].level=v);
 const p=lab.readPeaks();
 assert.ok(Math.abs(p.input[0]-.1)<1e-5);assert.ok(Math.abs(p.input[1]-.2)<1e-5);
 assert.ok(Math.abs(p.output[0]-.3)<1e-5);assert.ok(Math.abs(p.output[1]-1.05)<1e-5);
 assert.ok(!reach(analyzerNodes[0],lab.output),'meter signal cannot feed back into FX Lab output');
});
test('UI provides meters, output level, drag-order and non-modal editor',()=>{
 const ui=fs.readFileSync(path.resolve(__dirname,'../../fxlab-phase1-ui.js'),'utf8');
 const css=fs.readFileSync(path.resolve(__dirname,'../../fxlab-phase1.css'),'utf8');
 assert.match(ui,/makeMeterPair\('input'\)/);assert.match(ui,/makeMeterPair\('output'\)/);
 assert.match(ui,/class="sfFxOutputLevel"/);assert.match(ui,/next\.order\.splice/);
 assert.match(ui,/requestAnimationFrame\(renderMeters\)/);
 assert.match(css,/\.sfFxLabModal\{background:transparent!important;pointer-events:none!important\}/);
});

test('stereo mono-upmix input and post-bypass output fader feed metered output',()=>{
 const ctx=new Context(),lab=FX.create(ctx);
 assert.equal(lab.input.channelCount,2);
 assert.equal(lab.input.channelCountMode,'explicit');
 assert.equal(lab.input.channelInterpretation,'speakers');
 const outputFader=ctx.nodes.find(n=>n.kind==='gain'&&n.connections.includes(lab.output));
 assert.ok(outputFader,'single final fader feeds metered FX output');
 const s=FX.normalize(lab.state);s.enabled=false;s.outputLevelDb=-6;lab.set(s);
 assert.ok(Math.abs(outputFader.gain.value-FX.outputGain(-6))<1e-7);
 s.outputLevelDb=-60;lab.set(s);assert.equal(outputFader.gain.value,0);
 s.outputLevelDb=6;lab.set(s);assert.ok(Math.abs(outputFader.gain.value-FX.outputGain(6))<1e-7);
 s.enabled=true;lab.set(s);assert.ok(Math.abs(outputFader.gain.value-FX.outputGain(6))<1e-7);
 assert.equal(outputFader.connections.filter(n=>n===lab.output).length,1);
});
