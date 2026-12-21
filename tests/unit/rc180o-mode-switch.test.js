const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const section=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)+a.length));
test('Fixed→Poly mode switch does not change speed or source bounds',()=>{
 const code=section("$$('[data-mode]')","$$('.loopLen')");
 assert.match(code,/state.mode=b.dataset.mode/);
 assert.doesNotMatch(code,/sourceStart\s*=|sourceEnd\s*=|audioRegionDuration\s*=|playbackRate\s*=/);
});
test('short source stays short and blank fills physical Polyloop',()=>{
 const code=section('function physicalPlaybackBuffer(original,i){','function rampSeconds');
 assert.match(code,/source.duration-start,end-start,seconds\*rate/);
 assert.match(code,/Math.round\(seconds\*rate\*sr\)/);
 assert.match(code,/d.set\(a.subarray\(from,Math.min\(a.length,from\+count\)\),0\)/);
 assert.doesNotMatch(code,/resample|stretch|interpolat/);
});
test('Polyloop selection edits cannot resize the physical loop',()=>{
 const code=section('function finish(e){','surface.addEventListener(\'pointerup\'');
 assert.match(code,/dragKind=tosEditorDrag.kind/);
 assert.match(code,/Source Edit does not change physical tape length/);
 assert.doesNotMatch(code,/if\(needed>tr.loopLength\)/);
});
test('physical loop and source selection remain independent',()=>{
 assert.match(js,/function trackLoopLength\(i\)/);
 assert.match(js,/function selectedSourceBounds\(i,buffer,track=state\.tracks\[i\]\)/);
 assert.match(js,/function effectiveTrackSpeed\(i\)/);
});
test('PCM simulation: 10 seconds original in 30 seconds physical polyloop yields 10 audio + 20 blank',()=>{
 const body=section('function physicalPlaybackBuffer(original,i){','function rampSeconds');
 const fake={duration:10,sampleRate:10,length:100,numberOfChannels:1,getChannelData(){return Float32Array.from({length:100},(_,i)=>i+1)}};
 const env={
  state:{tracks:[{reverse:false,sourceStart:0,sourceEnd:null}]},
  audioCtx:{createBuffer:(channels,n,sr)=>({numberOfChannels:channels,length:n,sampleRate:sr,duration:n/sr,_data:new Float32Array(n),getChannelData(){return this._data;}})}
 };
 const fn=new Function('original','i','trackLoopLength','effectiveTrackSpeed','selectedSourceBounds','audioCtx','state','loopProcessedBuffer','Math',body.slice(body.indexOf('{')+1,body.lastIndexOf('}')));
 const selected=(i,b)=>({start:0,end:b.duration});
 const out=fn(fake,0,()=>30,()=>1,selected,env.audioCtx,env.state,b=>b,Math);
 assert.equal(out.duration,30);
 assert.equal(out.getChannelData(0)[0],1);
 assert.equal(out.getChannelData(0)[99],100);
 assert.equal(out.getChannelData(0)[100],0);
 assert.equal(out.getChannelData(0)[299],0);
 const half=fn(fake,0,()=>30,()=>.5,selected,env.audioCtx,env.state,b=>b,Math);
 assert.equal(half.duration,15);
 assert.equal(half.getChannelData(0)[99],100);
 assert.equal(half.getChannelData(0)[100],0);
});
