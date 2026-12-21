const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const editor=src.slice(src.indexOf('function editorSourceRegion(i){'),src.indexOf("window.addEventListener('resize'",src.indexOf('function editorSourceRegion(i){')));
const wave=src.slice(src.indexOf('function drawWaveToCanvas('),src.indexOf('function updateTapeScopePositions()'));
test('RC180bt: Source END editing permits selection without extending physical tape',()=>{
 assert.match(editor,/state.mode==='poly'\?120\*effectiveTrackSpeed\(i\):capacity/);
 assert.match(editor,/Math.min\(d.duration,d.initialStart\+d.maxCapacity\)/);
 assert.match(editor,/Source Edit does not change physical tape length/);
 assert.doesNotMatch(editor,/if\(needed>tr.loopLength\)tr.loopLength=/);
});
test('RC180n: Fixed loop source editing does not change shared physical splice length',()=>{
 assert.match(editor,/Source Edit does not change physical tape length/);
 assert.doesNotMatch(editor,/state\.loopLength\s*=/);
});
test('RC180bi: EDIT waveform and handles stay in original source orientation',()=>{
 assert.match(wave,/const viewX=x;/);
 assert.match(editor,/const left=clamp\(v.start\/reg.duration\*100/);
 assert.match(editor,/const right=clamp\(\(v.start\+\(v.end-v.start\)\*displayStretch\/100\)\/reg.duration\*100/);
 assert.match(editor,/return fraction\*duration/);
 assert.match(editor,/return norm\*duration/);
 assert.doesNotMatch(editor,/const viewX=tr.reverse/);
});
test('RC180bi: EDIT audible playhead maps through source instead of mirroring source lane',()=>{
 assert.match(editor,/const sourceAtHead=tapeEditPhysicalPlayPosition\(i\)/);
 assert.match(editor,/sourceAtHead===null\?'none':'block'/);
});
test('RC180n: editing is blocked during recording and affected-track-only reader updated',()=>{
 assert.match(editor,/loopRegionEditBlocked\(\)/);assert.match(editor,/\},\[i\]\)/);
});
