const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
function engine(sr){
 let Processor;
 class Base {constructor(){this.port={onmessage:null}}}
 const scope={sampleRate:sr,Float32Array,Float64Array,Math,Number,AudioWorkletProcessor:Base,registerProcessor(n,c){assert.equal(n,'SFVintagePhaseFlange');Processor=c;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../fxlab-vintage-phase-flange-worklet.js'),'utf8'),scope);
 return new Processor();
}
function block(e,vals={rate:35,depth:45,feedback:25,blend:50},input=null){
 const src=input||[new Float32Array(128),new Float32Array(128)];const out=[new Float32Array(128),new Float32Array(128)];
 const pars=Object.fromEntries(Object.entries(vals).map(([k,v])=>[k,new Float32Array([v])]));
 assert.equal(e.process([src],[out],pars),true);
 assert.ok(out.every(ch=>ch.every(Number.isFinite)),'nonfinite output');return out;
}
test('phase/flange: true two first-order stages and bounded 1–13ms flange at 44.1/48k',()=>{
 for(const sr of [44100,48000]){
  const e=engine(sr);block(e,{rate:100,depth:100,feedback:100,blend:100});
  assert.equal(e.apX1.length,2);assert.equal(e.apX2.length,2);
  assert.ok(e.delayL>=sr*.001-1 && e.delayL<=sr*.013+1);
  assert.ok(e.delayR>=sr*.001-1 && e.delayR<=sr*.013+1);
 }
});
test('phase/flange: 0.001–5 Hz log endpoints and no phase reset on RATE or reset',()=>{
 const e=engine(48000);let p={rate:0,depth:100,feedback:50,blend:20};
 for(let n=0;n<400;n++)block(e,p);
 assert.ok(Math.abs(e.rate-.001)<.0001);
 const before=e.phase;p.rate=100;block(e,p);
 assert.ok(e.phase>before);
 for(let n=0;n<200;n++)block(e,p);
 assert.ok(e.rate>4.9);
 const saved=e.phase;e.reset();assert.equal(e.phase,saved);
});
test('phase/flange: each engine outputs live sound and each track instance is independent',()=>{
 const a=engine(48000),b=engine(48000);const input=[new Float32Array(128),new Float32Array(128)];input[0][0]=.8;input[1][0]=.4;
 const outA=block(a,{rate:0,depth:30,feedback:35,blend:0},input);
 const outB=block(b,{rate:80,depth:85,feedback:50,blend:100},input);
 assert.ok(outA[0].some(x=>x!==0));assert.ok(outB[0].some(x=>x!==0));
 assert.notEqual(a.phase,b.phase);
 for(let n=0;n<1000;n++){block(a,{rate:10,depth:100,feedback:100,blend:0});block(b,{rate:95,depth:100,feedback:100,blend:100});}
});
test('phase/flange: silence, rate/feedback extremes and rapid changes remain finite',()=>{
 const e=engine(48000);
 for(let n=0;n<600;n++){
  const input=[new Float32Array(128),new Float32Array(128)];if(n%35===0)input[0][0]=input[1][0]=1;
  block(e,{rate:n%2?0:100,depth:n%3?100:0,feedback:n%4?100:0,blend:n%5?100:0},input);
 }
});
test('phase/flange: phase-only full-wet path creates strong cancellation and remains independent of flange',()=>{
 function gainAt(hz){
  const e=engine(48000);e.phase=.25;let signalEnergy=0,outputEnergy=0;
  for(let n=0;n<330;n++){
   const src=[new Float32Array(128),new Float32Array(128)];
   for(let i=0;i<128;i++)src[0][i]=src[1][i]=.25*Math.sin(2*Math.PI*hz*(n*128+i)/48000);
   const out=block(e,{rate:0,depth:100,feedback:0,blend:0},src);
   if(n>100)for(let i=0;i<128;i++){signalEnergy+=src[0][i]**2;outputEnergy+=out[0][i]**2;}
  }
  return Math.sqrt(outputEnergy/signalEnergy);
 }
 const low=gainAt(200),notch=gainAt(2200);
 assert.ok(low>.75,`Low-frequency reference unexpectedly attenuated: ${low}`);
 assert.ok(notch<.3,`Phase cancellation too weak: ${notch}`);
 const source=fs.readFileSync(path.join(__dirname,'../../fxlab-phase1.js'),'utf8');
 // Routing now retains old wet tails after an effect is disabled.
 assert.match(source,/smooth\(send\.gain,enabled\?1:0,ctx/);
 assert.match(source,/smooth\(dry\.gain,enabled\?1-m:1,ctx/);
 assert.match(source,/smooth\(wet\.gain,enabled\?m:lastWet,ctx/);
});
