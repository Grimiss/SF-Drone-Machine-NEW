const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const start=js.indexOf('function applySourceEditFades(');
assert.ok(start>0);
let pos=js.indexOf('{',start),depth=0,end=-1;
for(;pos<js.length;pos++) {if(js[pos]==='{')depth++;else if(js[pos]==='}'&&--depth===0){end=pos+1;break;}}
assert.ok(end>start);
const source=js.slice(start,end);
function apply(values,track,sr=100){
 const state={tracks:[track]};
 const f=vm.runInNewContext(`${source};applySourceEditFades`,{state,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});
 const input=new Float32Array(values);const buffer={length:input.length,sampleRate:sr,numberOfChannels:1,getChannelData:()=>input};
 f(buffer,0,input.length);return input;
}
test('TAPE VIEW is the visible identity beside the existing arrow',()=>{
 assert.match(js,/rc180rScreenTitle\.textContent='TAPE VIEW'/);
 assert.match(js,/setAttribute\('aria-label','TAPE VIEW — four track display'\)/);
 assert.match(css,/\.rc180rSharedScreen \.rc180rScreenTitle\{left:calc\(50% - 126px\)/);
 assert.match(css,/\.rc180arDirectionArrow\{left:calc\(50% - 56px\)/);
 assert.equal((html.match(/<div class="panelTitle">TAPE VIEW<\/div>/g)||[]).length,1);
});
test('rotation LED row and ALL/RND use the same CSS grid row',()=>{
 assert.match(css,/\.rotationCells\{grid-column:1!important;grid-row:2!important/);
 assert.match(css,/\.rotationPresets\{position:static!important;grid-column:2!important;grid-row:2!important/);
 assert.equal((html.match(/data-rotation-cell="15"/g)||[]).length,4);
});
test('fade defaults leave stored and derived PCM unchanged',()=>{
 const a=[1,.5,-.2,.75,-.6,1];assert.deepEqual([...apply(a,{})],a.map(Math.fround));
});
test('fade-in and fade-out affect only their intended samples',()=>{
 const a=apply(Array(100).fill(1),{fadeInSeconds:.2,fadeOutSeconds:.2});
 assert.equal(a[0],0);assert.ok(a[10]>.45&&a[10]<.55);assert.equal(a[40],1);
 assert.ok(a[85]<1&&a[85]>0);assert.equal(a[99],0);
});
test('short recorded source retains untouched blank tail',()=>{
 const a=apply(Array(100).fill(1).concat(Array(100).fill(0)),{fadeInSeconds:.1,fadeOutSeconds:.1});
 assert.ok(a.subarray(100).every(v=>v===0));
});
test('fade curves change shape while retaining same region',()=>{
 const flat=apply(Array(100).fill(1),{fadeInSeconds:.4,fadeInCurve:0});
 const convex=apply(Array(100).fill(1),{fadeInSeconds:.4,fadeInCurve:1});
 assert.ok(convex[20]<flat[20]);assert.equal(flat[70],convex[70]);
});
test('stereo is not collapsed; same fade envelope applies to each channel',()=>{
 const state={tracks:[{fadeInSeconds:.1,fadeOutSeconds:.1}]};
 const f=vm.runInNewContext(`${source};applySourceEditFades`,{state,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});
 const l=Float32Array.from(Array(100).fill(.7)),r=Float32Array.from(Array(100).fill(-.2));
 f({sampleRate:100,length:100,numberOfChannels:2,getChannelData:c=>c? r:l},0,100);
 assert.ok(Math.abs(l[5]/r[5]+3.5)<.00001);
});
test('fade metadata is persisted and legacy data defaults to zero',()=>{
 for(const key of ['fadeInSeconds','fadeOutSeconds','fadeInCurve','fadeOutCurve']){
  assert.match(js,new RegExp(`${key}:tr\\.${key}\\|\\|0`));
  assert.match(js,new RegExp(`tr\\.${key}=clamp\\(Number\\(src\\.${key}\\)\\|\\|0`));
 }
});
test('no new reader, clock or recording PCM writer appears in fade helper',()=>{
 assert.doesNotMatch(source,/AudioWorklet|currentTime|new AudioBufferSourceNode|startTrackRecording|writePcmFrame|transportClock/);
 assert.match(js,/return loopProcessedBuffer\(out,i,preparation\?\.eraseHead,preparation\?\.splice\);/);
 assert.match(js,/applySourceEditFades\(out,i,count,tr\)/);
});
test('editor fade handles are present in every lane and source window remains unchanged',()=>{
 for(const cls of ['inlineFadeInHandle','inlineFadeOutHandle','inlineFadeInCurveHandle','inlineFadeOutCurveHandle'])
  assert.equal((html.match(new RegExp(`class="${cls}"`,'g'))||[]).length,4);
 assert.match(js,/function drawInlineSourceEditor\(\)/);
 assert.match(js,/tr\.sourceStart=draft\.start;tr\.sourceEnd=draft\.end/);
});
function physicalBuffer(sourceData,track,physicalSeconds=2,sr=100){
 const startAt=js.indexOf('function physicalPlaybackBuffer(');
 let p=js.indexOf('{',startAt),dep=0,finish=-1;
 for(;p<js.length;p++){if(js[p]==='{')dep++;else if(js[p]==='}'&&--dep===0){finish=p+1;break;}}
 assert.ok(finish>startAt);
 const source=js.slice(startAt,finish);
 const original={numberOfChannels:1,length:sourceData.length,sampleRate:sr,duration:sourceData.length/sr,getChannelData:()=>sourceData};
 const state={tracks:[track]};
 const audioCtx={createBuffer:(channels,length,sampleRate)=>{const content=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:c=>content[c]};}};
 const fn=vm.runInNewContext(source+';physicalPlaybackBuffer',{state,audioCtx,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),trackLoopLength:()=>physicalSeconds,effectiveTrackSpeed:()=>1,selectedSourceBounds:(_i,b)=>({start:track.sourceStart||0,end:track.sourceEnd??b.duration}),loopProcessedBuffer:b=>b});
 return fn(original,0);
}
test('physical 2-second loop with 1-second source keeps one second of genuine blank after fade',()=>{
 const source=Float32Array.from(Array(100).fill(1));const saved=Float32Array.from(source);
 const out=physicalBuffer(source,{sourceStart:0,sourceEnd:1,fadeInSeconds:.1,fadeOutSeconds:.1},2);
 assert.equal(out.length,200);assert.equal(out.getChannelData(0)[0],0);
 assert.equal(out.getChannelData(0)[99],0);
 assert.ok(out.getChannelData(0).subarray(100).every(x=>x===0));
 assert.deepEqual(source,saved,'authoritative source PCM must be byte-identical');
});
test('exact physical loop length remains unchanged with long fades',()=>{
 const source=Float32Array.from(Array(100).fill(.75));
 const out=physicalBuffer(source,{sourceStart:0,sourceEnd:1,fadeInSeconds:99,fadeOutSeconds:99},1);
 assert.equal(out.length,100);assert.ok(out.getChannelData(0).every(Number.isFinite));
});
test('source-window selection plus fades uses selected material, not external PCM',()=>{
 const source=Float32Array.from([...Array(100).fill(.6),...Array(100).fill(.3)]);
 const out=physicalBuffer(source,{sourceStart:1,sourceEnd:2,fadeInSeconds:.1},2);
 const samples=out.getChannelData(0);
 assert.equal(samples[0],0);assert.ok(Math.abs(samples[50]-.3)<.00001);
 assert.ok(samples.subarray(100).every(x=>x===0));
});
