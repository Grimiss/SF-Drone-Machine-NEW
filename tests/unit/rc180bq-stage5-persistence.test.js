'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
test('Save Tape stores each published track buffer, not temporary sequential PCM',()=>{
 const snapshot=src.slice(src.indexOf('function tapeStateSnapshot('),src.indexOf('async function saveTapeToLibrary()'));
 assert.match(snapshot,/recordedLength:trackAudioBuffers\[i\]\?\.duration/);
 assert.match(snapshot,/audio:audioBufferToTapeData\(trackAudioBuffers\[i\]\)/);
 assert.doesNotMatch(snapshot,/captureOwnership|sequential\.pcm/);
});
test('Load Tape restores per-track independent loop length and source',()=>{
 const load=src.slice(src.indexOf('async function loadTapeFromLibrary()'),src.indexOf('async function loadTapeFromLibrary()')+4200);
 assert.match(load,/restoredBuffers\[i\]=preparedBuffers\[i\]\|\|null/);
 assert.match(load,/if\(src\.loopLength!=null\)tr\.loopLength=src\.loopLength/);
});
test('Stage 5 publication uses exact frozen physical duration and resets track start',()=>{
 assert.match(src,/state\.tracks\[i\]\.loopLength=newCandidate\?b\.duration:rec\.loopLength/);
 assert.match(src,/if\(newCandidate\)\{state\.tracks\[i\]\.position=0;state\.tracks\[i\]\.loopStart=0;/);
 assert.match(src,/buffer\.copyToChannel\(channel\.subarray\(0,frames\),c\)/);
});
test('independent per-track playback uses per-track source buffers',()=>{
 assert.match(src,/const tr=state\.tracks\[i\],buffer=trackAudioBuffers\[i\]/);
 assert.match(src,/source\.loopEnd=source\.buffer\.duration/);
});
