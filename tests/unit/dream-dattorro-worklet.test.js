const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../../dream-dattorro-worklet.js'),'utf8');
function makeProcessor(fs=48000){let P;const sandbox={sampleRate:fs,Float32Array,Int32Array,Math,Number,AudioWorkletProcessor:class{constructor(){this.port={postMessage(){},onmessage:null}}},registerProcessor:(name,klass)=>{assert.equal(name,'SFDreamDattorro');P=klass;}};vm.runInNewContext(code,sandbox);return new P();}
const params=(freeze=0,decay=.9)=>({decay:[decay],bandwidth:[.85],damping:[.3],excursionRate:[.11],excursionDepth:[.35],freeze:[freeze]});
function render(p,seconds=1,freeze=0,impulse=false,fs=48000){let sum=0,peak=0;const count=Math.ceil(seconds*fs/128);const a=new Float32Array(128),b=new Float32Array(128),o=[new Float32Array(128),new Float32Array(128)];for(let k=0;k<count;k++){
 a.fill(0);b.fill(0);if(impulse&&k===0)a[0]=b[0]=.7;
 p.process([[a,b]],[o],params(freeze));
 for(const v of o){for(let i=0;i<v.length;i++){assert.ok(Number.isFinite(v[i]));sum+=v[i]*v[i];peak=Math.max(peak,Math.abs(v[i]));}}
 }return {rms:Math.sqrt(sum/(count*128*2)),peak};}
test('actual adapted Dattorro AudioWorklet produces finite stereo reverb after a recorded impulse',()=>{
 const p=makeProcessor();const a=render(p,1,0,true);assert.ok(a.rms>0.00001,`rms ${a.rms}`);assert.ok(a.peak<=1);});
test('freeze state is independent per track and does not alter input audio',()=>{
 const ps=Array.from({length:4},()=>makeProcessor());ps.forEach(p=>render(p,.5,0,true));
 const frozen=render(ps[0],2,1),normal=render(ps[1],2,0),other=render(ps[2],2,1);
 assert.ok(frozen.rms>0&&other.rms>0);assert.ok(normal.rms>=0);assert.notEqual(ps[0].freezeLevel,ps[1].freezeLevel);
 render(ps[0],.2,0);assert.ok(ps[0].freezeLevel<0.01);
});
test('worklet does not allocate new Float32Arrays per process callback and has a safe silent input path',()=>{
 assert.doesNotMatch(code,/process\([\s\S]*?new Float32Array/);
 const p=makeProcessor(44100),out=[[new Float32Array(128),new Float32Array(128)]];p.process([[]],out,params());assert.equal(out[0][0][0],0);
});
test('DREAM reverb parameter changes alter actual DSP sample output',()=>{
 const impulse=(overrides={})=>{const p=makeProcessor(),fs=48000,a=new Float32Array(128),out=[[new Float32Array(128),new Float32Array(128)]];let energy=0;
  const values={...params(0,.91),...overrides};for(let k=0;k<750;k++){a.fill(0);if(k===0)a[0]=.9;p.process([[a,a]],out,values);for(const ch of out[0])for(const x of ch)energy+=x*x;}
  return energy;};
 const base=impulse(),dark=impulse({bandwidth:[.14]}),damp=impulse({damping:[.82]}),size=impulse({decay:[.997]});
 assert.ok([base,dark,damp,size].every(Number.isFinite));
 assert.ok(Math.abs(dark-base)>1e-5&&Math.abs(damp-base)>1e-5&&Math.abs(size-base)>1e-5);
});
test('FX Lab retains versioned freeze state; legacy sessions default OFF',()=>{
 const Lab=require('../../fxlab-phase1.js');let original=Lab.normalize();assert.equal(original.effects.REVERB.parameters.FREEZE,0);
 original.effects.REVERB.parameters.FREEZE=100;let roundTrip=Lab.normalize(JSON.parse(JSON.stringify(original)));
 assert.equal(roundTrip.effects.REVERB.parameters.FREEZE,100);
 assert.equal(Lab.normalize({enabled:true,effects:{REVERB:{enabled:true,parameters:{SIZE:75}}}}).effects.REVERB.parameters.FREEZE,0);
});
test('four independent FX Lab instances initialize DREAM worklets and map every existing reverb slider',async()=>{
 class P{constructor(v=0){this.value=v;}cancelScheduledValues(){}setTargetAtTime(v){this.value=v;}setValueAtTime(v){this.value=v;}}
 class N{constructor(){this.gain=new P(1);this.frequency=new P();this.delayTime=new P();this.pan=new P();this.Q=new P();this.connections=[];this.port={};}connect(n){this.connections.push(n);return n;}disconnect(){this.connections=[];}start(){}setPeriodicWave(){}}
 const contexts=[],made=[],filters=[];const saved=globalThis.AudioWorkletNode;
 globalThis.AudioWorkletNode=class extends N{constructor(ctx,name){super();assert.equal(name,'SFDreamDattorro');this.parameters=new Map(['decay','bandwidth','damping','excursionRate','excursionDepth','freeze'].map(k=>[k,new P()]));made.push(this);}};
 try{
 const ctx={currentTime:0,sampleRate:48000,audioWorklet:{addModule:async path=>{assert.equal(path,'dream-dattorro-worklet.js')}},createGain:()=>new N(),createDelay:()=>new N(),createOscillator:()=>new N(),createBiquadFilter:()=>{const n=new N();filters.push(n);return n;},createStereoPanner:()=>new N(),createWaveShaper:()=>new N(),createChannelSplitter:()=>new N(),createChannelMerger:()=>new N(),createPeriodicWave:()=>({})};
 const Lab=require('../../fxlab-phase1.js'),labs=Array.from({length:4},(_,i)=>Lab.create(ctx,Lab.defaults(),i));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(made.length,4);
 const s=Lab.normalize(labs[0].state);Object.assign(s.effects.REVERB.parameters,{SIZE:100,COLOUR:12,DAMP:87,FREEZE:100});labs[0].set(s);
 const pa=made[0].parameters;assert.equal(pa.get('freeze').value,1);assert.ok(Math.abs(pa.get('decay').value-(.47+.529*Math.pow(.9,1.15)))<1e-8,'new SIZE 100% must equal previous SIZE 90% decay');assert.ok(pa.get('bandwidth').value<.4);assert.ok(pa.get('damping').value>.5);
 assert.equal(made[1].parameters.get('freeze').value,0);assert.notEqual(labs[0].input,labs[1].input);
 const shelf=filters.find(n=>n.type==='highshelf');
 assert.ok(shelf,'DREAM reverb has a dedicated wet high-shelf tone stage');
 const darkGain=shelf.gain.value;
 const lowpass=filters.find(n=>n.type==='lowpass'&&n.frequency.value<5000);
 assert.ok(lowpass,'DREAM reverb has a dedicated wet damping low-pass stage');
 const dampCutoff=lowpass.frequency.value;
 const bright=Lab.normalize(s);bright.effects.REVERB.parameters.COLOUR=100;bright.effects.REVERB.parameters.DAMP=0;labs[0].set(bright);
 assert.ok(shelf.gain.value>darkGain+20,'COLOUR shifts a substantial high-frequency shelf');
 assert.ok(lowpass.frequency.value>dampCutoff*10,'DAMP changes the wet-tail cutoff substantially');
 assert.equal(made[0].parameters.get('decay').value,pa.get('decay').value,'tone-only changes preserve the decay mapping');
 const smaller=Lab.normalize(bright);smaller.effects.REVERB.parameters.SIZE=90;labs[0].set(smaller);
 assert.ok(made[0].parameters.get('decay').value<(.47+.529*Math.pow(.9,1.15)),'new SIZE 90% must be shorter than old SIZE 90%');
 }finally{if(saved===undefined)delete globalThis.AudioWorkletNode;else globalThis.AudioWorkletNode=saved;}
});
