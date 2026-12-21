const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {stretch}=require('../../source-stretch');
const source=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
function tone(n,rate=16000,f=440){return Float32Array.from({length:n},(_,i)=>Math.sin(2*Math.PI*f*i/rate)*.6)}
for(const ratio of [.5,1,1.5,2])test(`WSOLA ratio ${ratio} yields exact sample duration`,()=>{
 const input=tone(16000),before=input.slice();const out=stretch([input],ratio,16000);
 assert.equal(out[0].length,Math.round(input.length*ratio));assert.deepEqual(input,before);
 assert.ok(out[0].every(Number.isFinite));
 if(ratio===1)assert.equal(out[0],input);
});
test('stereo WSOLA uses shared timing and preserves channel identity',()=>{
 const left=tone(16000),right=Float32Array.from(left,x=>x*.37);
 const [a,b]=stretch([left,right],1.5,16000);
 assert.equal(a.length,b.length);
 let error=0;for(let i=0;i<a.length;i++)error=Math.max(error,Math.abs(b[i]-.37*a[i]));
 assert.ok(error<1e-5,`channel mismatch ${error}`);
});
test('invalid ranges and mismatched stereo fail without changing source',()=>{
 assert.throws(()=>stretch([tone(1000)],2.5,16000));
 assert.throws(()=>stretch([tone(1000),tone(900)],1.5,16000));
});
test('derived source is separated from original and 100% bypasses',()=>{
 assert.match(source,/if\(ratio===1\)return \{source,bounds:selectedSourceBounds/);
 assert.match(source,/source\.getChannelData\(c\)\.slice\(start,end\)/);
 assert.match(source,/const stretchedMaterialCache=new WeakMap/);
 assert.match(source,/preparation=derivedPhysicalPreparation\(preparation\)/);
});
test('live and bounce both enter shared physical buffer preparation',()=>{
 assert.match(source,/source\.buffer=physicalPlaybackBuffer\(buffer,i,physicalInputs\)/);
 assert.match(source,/const prepared=physicalPlaybackBuffer\(buffer,i,preparation\)/);
});
test('Source Edit, tape state, reset and old tapes support stretch',()=>{
 assert.match(source,/stretchPercent:100,sourceStart/);
 assert.match(source,/stretchPercent:tr\.stretchPercent\?\?100/);
 assert.match(source,/tr\.stretchPercent=clamp\(Number\(src\.stretchPercent\)\|\|100,50,200\)/);
 assert.match(source,/tr\.stretchPercent=100;tr\.sourceGainDb=0/);
 assert.match(html,/<script src="source-stretch\.js"><\/script><script src="fx-inserts-stage1\.js"><\/script><script src="tape-file\.js"><\/script><script src="fourtrack-wireframe\.js"><\/script>/);
});
for(const ratio of [.5,1.5,2])test(`440Hz pitch stays within 3% at stretch ${ratio}`,()=>{
 const input=tone(16000,16000,440),output=stretch([input],ratio,16000)[0];
 const begin=Math.round(output.length*.2),end=Math.round(output.length*.8);
 let crossings=0;for(let i=begin;i<end-1;i++)if(output[i]<=0&&output[i+1]>0)crossings++;
 const frequency=crossings*16000/(end-begin);
 assert.ok(Math.abs(frequency-440)<14,`pitch drift: ${frequency} Hz`);
});
const vm=require('node:vm');
function extract(name){const at=source.indexOf('function '+name+'(');assert.ok(at>=0,name);let brace=source.indexOf('{',at),depth=0;for(let i=brace;i<source.length;i++){if(source[i]==='{')depth++;if(source[i]==='}'&&!--depth)return source.slice(at,i+1)}throw Error(name)}
function bufferFrom(channels,sr){return {sampleRate:sr,numberOfChannels:channels.length,length:channels[0].length,duration:channels[0].length/sr,getChannelData:c=>channels[c]}}
function testEnvironment(){
 const ctx={Math,WeakMap,Map,Float32Array,window:{SoundFactorySourceStretch:require('../../source-stretch')},clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),loopProcessedBuffer:b=>b};
 ctx.audioCtx={createBuffer:(c,n,sr)=>bufferFrom(Array.from({length:c},()=>new Float32Array(n)),sr)};
 ctx.state={tracks:[{sourceStart:0,sourceEnd:null,stretchPercent:100,reverse:false,fadeInSeconds:0,fadeOutSeconds:0}]};
 vm.createContext(ctx);
 vm.runInContext('const stretchedMaterialCache=new WeakMap();\n'+['selectedSourceBounds','derivedSourceMaterial','derivedPhysicalPreparation','physicalPlaybackBuffer'].map(extract).join('\n'),ctx);
 return ctx;
}
test('physical tape remains fixed, blank tape survives, original PCM immutable',()=>{
 const ctx=testEnvironment(),pcm=tone(4000,8000),original=pcm.slice(),buffer=bufferFrom([pcm],8000);
 const track={...ctx.state.tracks[0],stretchPercent:150};
 const prep={sourceBuffer:buffer,track,bounds:{start:0,end:.5},physicalLength:1,effectiveSpeed:1,createBuffer:ctx.audioCtx.createBuffer};
 const result=ctx.physicalPlaybackBuffer(buffer,0,prep);
 assert.equal(result.length,8000);
 assert.ok(result.getChannelData(0).slice(6000).every(x=>x===0));
 assert.deepEqual(pcm,original);
 assert.equal(buffer.length,4000);
 const cachedA=ctx.derivedSourceMaterial(buffer,track,ctx.audioCtx.createBuffer);
 const cachedB=ctx.derivedSourceMaterial(buffer,track,ctx.audioCtx.createBuffer);
 assert.equal(cachedA.source,cachedB.source);
 const originalAt100=ctx.derivedSourceMaterial(buffer,{...track,stretchPercent:100},ctx.audioCtx.createBuffer);
 assert.equal(originalAt100.source,buffer);
});
test('stereo derived material remains stereo and source selection is respected',()=>{
 const ctx=testEnvironment(),left=tone(8000,8000),right=Float32Array.from(left,x=>x*.25),buffer=bufferFrom([left,right],8000);
 const track={...ctx.state.tracks[0],sourceStart:.25,sourceEnd:.75,stretchPercent:200};
 const derived=ctx.derivedSourceMaterial(buffer,track,ctx.audioCtx.createBuffer);
 assert.equal(derived.source.numberOfChannels,2);assert.equal(derived.source.length,8000);
 let maxError=0;for(let i=0;i<8000;i++)maxError=Math.max(maxError,Math.abs(derived.source.getChannelData(1)[i]-.25*derived.source.getChannelData(0)[i]));
 assert.ok(maxError<1e-5);
 assert.equal(buffer.length,8000);
});
