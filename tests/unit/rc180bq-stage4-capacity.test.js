'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const writer=src.slice(src.indexOf('function writePcmFrame(rec,incoming){'),src.indexOf('function pcmRecToBuffer(rec){'));
const helper=require('../../polyloop-sequential-capture');
function h(kind='new-polyloop'){
 const sequential=helper.createBoundedSequentialCapture({channels:1,frameCapacity:5});
 const owner=kind==='new-polyloop'?{kind,sequential}:{kind};
 const rec={track:0,channels:1,pcm:[new Float32Array(3)],loopSamples:3,loopLength:.3,writeSample:0,writePosSeconds:0,physicalDistance:0,samplesWritten:0,overdub:false,captureOwnership:owner};
 const calls=[];const state={transport:'RECORDING',mode:'poly',tos:{pass:'CONTINUOUS',loopOn:true},tracks:[{position:0}]};
 const c={state,recordingPaused:false,recordingStopRequested:false,audioCtx:{sampleRate:10},currentTransportVelocity:()=>1,effectiveTapeSpeed:()=>1,sampleLinear:(a,x)=>a[Math.min(a.length-1,Math.floor(x))]||0,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),wrapTapePosition:(p,l)=>((p%l)+l)%l,queueMicrotask:fn=>calls.push(fn),stopTrackRecording:()=>{calls.push('STOP')},Math,Float32Array};vm.createContext(c);vm.runInContext(writer,c);
 return {rec,c,calls,sequential,append:arr=>c.writePcmFrame(rec,[Float32Array.from(arr)])};
}
test('physical frame capacity triggers shared STOP at exactly 5 frames',()=>{const x=h();x.append([1,2,3]);x.append([4,5,6]);assert.equal(x.rec.samplesWritten,5);assert.equal(x.sequential.acceptedFrameCount,5);assert.equal(x.calls.length,1);x.calls[0]();assert.equal(x.calls[1],'STOP')});
test('no physical ring write or new stop request after capacity',()=>{const x=h();x.append([1,2,3,4,5]);const before=Array.from(x.rec.pcm[0]);x.append([9,9]);assert.deepEqual(Array.from(x.rec.pcm[0]),before);assert.equal(x.rec.samplesWritten,5);assert.equal(x.calls.length,1)});
test('established recording retains unbounded original circular behaviour',()=>{const x=h('established-polyloop');x.append([1,2,3,4,5,6,7]);assert.equal(x.rec.samplesWritten,7);assert.equal(x.calls.length,0)});
test('physical-frame count is used rather than wall-clock',()=>{assert.match(writer,/temporary\.frameCapacity-temporary\.acceptedFrameCount/);assert.doesNotMatch(writer,/performance\.now|Date\.now|setTimeout/)});
