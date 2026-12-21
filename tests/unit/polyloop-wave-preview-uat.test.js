'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const capture=require('../../polyloop-sequential-capture.js');
test('new Polyloop waveform preview reads accepted sequential PCM, not old ring',()=>{
 assert.match(src,/liveSequential\.acceptedFrameCount/);
 assert.match(src,/liveSequential\.pcm/);
 assert.match(src,/if\(liveSequential\)\{/);
 const preview=src.split('if(liveSequential){')[1].split('return;')[0];
 assert.doesNotMatch(preview,/wrapTapePosition|effectiveLoop\(|rec\.loopLength|rec\.pcm|performance\.now|Date\.now/);
});
test('sequential source survives old ten-second boundary without wrapping',()=>{
 const sr=100,cap=capture.createBoundedSequentialCapture({channels:1,frameCapacity:120*sr});
 cap.appendPhysicalFrames([Float32Array.from({length:10*sr},(_,i)=>i/10000)]);
 cap.appendPhysicalFrames([Float32Array.from({length:15*sr},(_,i)=>(i+1000)/10000)]);
 assert.equal(cap.acceptedFrameCount,2500);
 assert.equal(cap.pcm[0][0],0);
 assert.ok(Math.abs(cap.pcm[0][2499]-.2499)<1e-5);
});
