'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');
const SoundFactoryPolyloopFreeze=require('../../polyloop-freeze');
const SoundFactorySequentialCapture=require('../../polyloop-sequential-capture');
const src=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const match=src.match(/const code=`([\s\S]*?)`;/);assert.ok(match,'production worklet source extractable');
function make(newPolyloop=true){
 let Processor;const events=[];let frame=0;
 class Base{constructor(){this.port={postMessage:(m)=>events.push(m),onmessage:null};}}
 const context={AudioWorkletProcessor:Base,registerProcessor:(name,p)=>Processor=p,currentFrame:0,currentTime:0,Float32Array};vm.createContext(context);vm.runInContext(match[1],context);
 const proc=new Processor({processorOptions:{newPolyloop}});
 const send=m=>proc.port.onmessage({data:m});
 const process=(left=[.1,.2],right)=>{context.currentFrame=frame;context.currentTime=frame/48000;proc.process([[new Float32Array(left),...(right?[new Float32Array(right)]:[])]]);frame+=128;};
 return {events,send,process,proc};
}
for(const [name,fn] of Object.entries({
 'pre-init processing emits no PCM':()=>{const h=make();h.process();assert.equal(h.events.length,0)},
 'INIT token is READY before first emitted PCM':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.process();assert.deepEqual(h.events.map(x=>x.type),['capture-ready','capture-pcm']);assert.equal(h.events[1].token,'a')},
 'first valid PCM has exact original channel values':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.process([.25,.75]);assert.deepEqual([...h.events[1].channels[0]],[.25,.75])},
 'wrong init rejected':()=>{const h=make();h.send({type:'capture-init',token:''});h.process();assert.equal(h.events.length,0)},
 'duplicate init does not reassign token':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.send({type:'capture-init',token:'b'});h.process();assert.equal(h.events.filter(x=>x.type==='capture-ready').length,1);assert.equal(h.events.at(-1).token,'a')},
 'STOP posts ACK after all earlier PCM':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.process();h.send({type:'capture-stop',token:'a'});h.process();assert.deepEqual(h.events.map(x=>x.type),['capture-ready','capture-pcm','capture-stop-ack'])},
 'STOP excludes all later PCM':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.send({type:'capture-stop',token:'a'});h.process();assert.equal(h.events.filter(x=>x.type==='capture-pcm').length,0)},
 'STOP before init cannot ACK or produce PCM':()=>{const h=make();h.send({type:'capture-stop',token:'a'});h.process();assert.equal(h.events.length,0)},
 'STOP after INIT but before first quantum ACKs without PCM':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.send({type:'capture-stop',token:'a'});h.process();assert.deepEqual(h.events.map(x=>x.type),['capture-ready','capture-stop-ack'])},
 'wrong token STOP cannot close owner':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.send({type:'capture-stop',token:'b'});h.process();assert.equal(h.events.at(-1).type,'capture-pcm')},
 'duplicate STOP emits one ACK':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.send({type:'capture-stop',token:'a'});h.send({type:'capture-stop',token:'a'});assert.equal(h.events.filter(x=>x.type==='capture-stop-ack').length,1)},
 'stereo channels aligned':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.process([.1,.2],[.3,.4]);assert.equal(h.events.at(-1).channels.length,2);assert.equal(h.events.at(-1).channels[0].length,h.events.at(-1).channels[1].length)},
 'legacy processor still emits PCM without INIT':()=>{const h=make(false);h.process();assert.equal(h.events[0].type,'capture-pcm');assert.equal(h.events[0].token,null)},
 'processor cutoff is quantum frame, not wall-clock':()=>{const h=make();h.send({type:'capture-init',token:'a'});h.process();h.send({type:'capture-stop',token:'a'});assert.equal(h.events.at(-1).cutoffFrame,0)},
 'two processors do not share identity':()=>{const a=make(),b=make();a.send({type:'capture-init',token:'a'});b.send({type:'capture-init',token:'b'});a.process();b.process();assert.equal(a.events.at(-1).token,'a');assert.equal(b.events.at(-1).token,'b')},
 'production new-Polyloop callback enforces token':()=>{assert.match(src,/if\(m\.token!==rec\.recordToken\)return/)},
 'production established cutoff independent of ACK wait':()=>{assert.match(src,/if\(!rec\.recordToken\)\{rec\.captureCutoff=true;sfPolyloopDiag\('ESTABLISHED_CUTOFF'/)},
 'production STOP retains port handler through ACK':()=>{assert.match(src,/await Promise\.all\(newOwners\)/);assert.ok(src.indexOf('await Promise.all(newOwners)')<src.indexOf("for(const [i,rec] of activeRecorders)if(rec.recordToken){\n    sfPolyloopDiag('DRAIN_COMPLETE'",src.indexOf('async function finishTrackRecording')))},
 'failure timeout only rejects, never resolves':()=>{assert.match(src,/setTimeout\(\(\)=>reject\(Error\('Polyloop STOP acknowledgement missing'\)\),5000\)/)},
 'stage 2B dual-write remains':()=>{assert.match(src,/sequential\.appendPhysicalFrames\(generated\)/)},
 'sequential publication requires acknowledged frozen owner':()=>{assert.match(src,/if\(!rec.stopAck\|\|!owner.finalised/);assert.match(src,/newPolyloopCandidates\.set\(i,makeNewPolyloopCandidate\(rec\)\)/)},
}))test(name,fn);

// Execute the production main-thread callback and shared STOP coordinator in a
// deterministic VM. This tests ownership and failure semantics, not just text.
function mainHarness(kinds=['new']){
 const received=[],published=[],events=[],timeouts=[];
 const state={transport:'RECORDING',tracks:kinds.map(()=>({name:'TRACK',sos:false}))};
 const activeRecorders=new Map();
 const c={window:{},sfPolyloopDiag:()=>{},activeRecorders,state,recordingPaused:false,recordingStopRequested:false,recordPassTimer:null,
  transportClock:null,trackAudioBuffers:[],audioCtx:{sampleRate:48000,createBuffer:(channels,length,rate)=>{const pcm=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,copyToChannel:(data,ch)=>pcm[ch].set(data),getChannelData:ch=>pcm[ch]}}},inputSplitter:null,
  clearTimeout:()=>{},setTimeout:fn=>{timeouts.push(fn);return timeouts.length},
  stopMetronome:()=>{},stopPlaybackAudio:()=>{},transportSnapshot:()=>{},releaseTrack9IfIdle:()=>{},
  setTransport:name=>{state.transport=name;events.push('transport:'+name)},
  pcmRecToBuffer:rec=>{published.push(rec.track);return {duration:1}},
  latestRecordingPassFromRecorder:()=>null,tapeEditSnapshot:()=>null,
  tapeEditRecordingAccepted:()=>{},tapeEditSet:()=>{},clearRecordingPreview:()=>{},syncTrack:()=>{},drawTrackWave:()=>{},
  updateRecordReady:()=>{},save:()=>{},startPlaybackAudio:async()=>{},beginTransportMotion:()=>{},
  effectiveTapeSpeed:()=>1,startMetronome:()=>{},
  writePcmFrame:(rec,pcm)=>{received.push({track:rec.track,pcm})},
  SoundFactoryPolyloopFreeze,Float32Array,Promise,Error,Map,Array,console};
 vm.createContext(c);
 const handlerStart=src.indexOf('processor.port.onmessage=e=>{',src.indexOf('async function startTrackRecording'));
 const handlerEnd=src.indexOf('    activeRecorders.set(i,rec);',handlerStart);
 const handler=src.slice(handlerStart,handlerEnd);
 kinds.forEach((kind,i)=>{
   const rec={track:i,recordToken:kind==='new'?`test-${i}`:null,recordReady:kind!=='new',stopPending:false,stopAck:false,
     samplesWritten:1,overdub:false,loopLength:1,processor:{port:{postMessage:m=>events.push({track:i,...m}),onmessage:null},disconnect:()=>events.push({track:i,type:'disconnect'})},routeNodes:[],pcm:[],captureOwnership:kind==='new'?{kind:'new-polyloop',recordToken:`test-${i}`,channels:1,maximumCaptureFrames:16,sequential:SoundFactorySequentialCapture.createBoundedSequentialCapture({channels:1,frameCapacity:16})}:{kind:'established-polyloop'}};
   c.rec=rec;c.processor=rec.processor;c.i=i;
   vm.runInContext(`(function(rec,processor){${handler}})(rec,processor)`,c);activeRecorders.set(i,rec);
 });
 const start=src.indexOf('let polyloopRecordingSerial=0;');const end=src.indexOf('function formatTime(',start);
 vm.runInContext(src.slice(start,end),c);
 const emit=(i,data)=>activeRecorders.get(i)?.processor.port.onmessage?.({data});
 return {c,state,activeRecorders,received,published,events,timeouts,emit,stop:()=>vm.runInContext("stopTrackRecording('STOPPED')",c)};
}
test('new-only STOP awaits final PCM and ACK, then commits compatibility ring',async()=>{
 const h=mainHarness();h.emit(0,{type:'capture-ready',token:'test-0'});const pending=h.stop();
 assert.equal(h.published.length,0);assert.equal(h.events.find(x=>x.type==='capture-stop').token,'test-0');
 h.emit(0,{type:'capture-pcm',token:'test-0',channels:[[.5]]});assert.equal(h.received.length,1);
 h.emit(0,{type:'capture-stop-ack',token:'test-0',cutoffFrame:128});await pending;
 assert.deepEqual(h.published,[0]);assert.equal(h.state.transport,'STOPPED');
});
test('mixed STOP cuts off established PCM while new owner drains',async()=>{
 const h=mainHarness(['established','new']);h.emit(1,{type:'capture-ready',token:'test-1'});
 h.emit(0,{channels:[[.2]]});const before=h.received.length;const pending=h.stop();
 h.emit(0,{channels:[[.9]]});assert.equal(h.received.length,before);
 h.emit(1,{type:'capture-pcm',token:'test-1',channels:[[.7]]});assert.equal(h.received.length,before+1);
 assert.deepEqual(h.published,[0]);
 h.emit(1,{type:'capture-stop-ack',token:'test-1',cutoffFrame:128});await pending;
 assert.deepEqual(h.published,[0,1]);
});
test('two new ACKs are independently required',async()=>{
 const h=mainHarness(['new','new']);h.emit(0,{type:'capture-ready',token:'test-0'});h.emit(1,{type:'capture-ready',token:'test-1'});
 let done=false;const pending=h.stop().then(()=>{done=true});
 h.emit(1,{type:'capture-stop-ack',token:'test-1',cutoffFrame:0});await Promise.resolve();await Promise.resolve();assert.equal(done,false);
 h.emit(0,{type:'capture-stop-ack',token:'test-0',cutoffFrame:0});await pending;assert.equal(done,true);
});
test('wrong and duplicate ACK cannot finish or reopen a recorder',async()=>{
 const h=mainHarness();h.emit(0,{type:'capture-ready',token:'test-0'});const pending=h.stop();
 h.emit(0,{type:'capture-stop-ack',token:'wrong',cutoffFrame:0});assert.equal(h.activeRecorders.get(0).stopAck,false);
 h.emit(0,{type:'capture-stop-ack',token:'test-0',cutoffFrame:0});h.emit(0,{type:'capture-stop-ack',token:'test-0',cutoffFrame:0});await pending;
 assert.equal(h.published.length,1);
});
test('missing ACK fails rather than publishes',async()=>{
 const h=mainHarness(['established','new']);h.emit(1,{type:'capture-ready',token:'test-1'});
 const pending=h.stop();assert.equal(h.timeouts.length,1);h.timeouts[0]();
 await assert.rejects(pending,/acknowledgement missing/);
 assert.deepEqual(h.published,[0]);assert.equal(h.state.transport,'STOPPED');
});
test('STOP before READY rejects subsequent PCM and still drains',async()=>{
 const h=mainHarness();const pending=h.stop();h.emit(0,{type:'capture-ready',token:'test-0'});
 h.emit(0,{type:'capture-pcm',token:'test-0',channels:[[1]]});assert.equal(h.received.length,0);
 h.emit(0,{type:'capture-stop-ack',token:'test-0',cutoffFrame:0});await pending;
});

test('Stage 5: actual STOP publishes frozen sequential PCM with exact physical length',async()=>{
 const h=mainHarness();const rec=h.activeRecorders.get(0);
 rec.captureOwnership.sequential.appendPhysicalFrames([new Float32Array([.2,.4,.6,.8])]);
 rec.samplesWritten=4;
 h.emit(0,{type:'capture-ready',token:'test-0'});const pending=h.stop();
 assert.equal(h.c.trackAudioBuffers[0],undefined,'must not publish before ACK');
 h.emit(0,{type:'capture-stop-ack',token:'test-0',cutoffFrame:128});await pending;
 const b=h.c.trackAudioBuffers[0];assert.equal(b.length,4);assert.equal(b.sampleRate,48000);
 assert.deepEqual(Array.from(b.getChannelData(0)),Array.from(new Float32Array([.2,.4,.6,.8])));
 assert.equal(h.state.tracks[0].loopLength,4/48000);
 assert.equal(rec.captureOwnership.finalAcceptedFrameCount,4);
});
test('Stage 5: failed new source candidate cannot replace established published tape',async()=>{
 const h=mainHarness(['established','new']);const rec=h.activeRecorders.get(1);
 rec.captureOwnership.sequential.appendPhysicalFrames([new Float32Array([NaN])]);
 h.emit(1,{type:'capture-ready',token:'test-1'});const pending=h.stop();
 h.emit(1,{type:'capture-stop-ack',token:'test-1',cutoffFrame:128});
 await assert.rejects(pending,/Non-finite Polyloop source PCM/);
 assert.deepEqual(h.published,[0]);assert.equal(h.c.trackAudioBuffers[1],undefined);
 assert.equal(h.state.transport,'STOPPED');
});
