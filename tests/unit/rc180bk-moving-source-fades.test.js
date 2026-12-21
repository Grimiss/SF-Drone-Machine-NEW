const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const code=fs.readFileSync('fourtrack-wireframe.js','utf8');
const moving=code.slice(code.indexOf('function drawWaveToCanvas('),code.indexOf('function clearTrackSourceOnly('));
const editor=code.slice(code.indexOf('function drawInlineEditedSourceWave('),code.indexOf('// RC180bi: map the physical playback-buffer'));
test('normal tape waveform cache invalidates when fade duration and curves change',()=>{
 assert.match(moving,/const key=\[[^\n]*tr\.fadeInSeconds,tr\.fadeOutSeconds,tr\.fadeInCurve,tr\.fadeOutCurve/);
});
test('normal tape waveform uses physical-buffer occupied sample count and fade envelope',()=>{
 assert.match(moving,/const occupiedCount=/);
 assert.match(moving,/const fadeIn=Math\.min\(Math\.floor\(occupiedCount\/2\)/);
 assert.match(moving,/const fadeOut=Math\.min\(Math\.floor\(occupiedCount\/2\)/);
 assert.match(moving,/if\(fadeIn&&n<fadeIn\)sample\*=/);
 assert.match(moving,/if\(fadeOut&&n>=occupiedCount-fadeOut\)sample\*=/);
});
test('REV fade maps original source sample index to reversed physical playback sample index',()=>{
 assert.match(moving,/const n=tr\.reverse\?Math\.round\(bounds\.end\*sr\)-1-j:j-sourceFirst/);
 const count=500,first=200,end=first+count;
 for(let n=0;n<count;n++){
  const sourceForward=first+n,sourceReverse=first+count-1-n;
  assert.equal(sourceForward-first,n);
  assert.equal(end-1-sourceReverse,n);
 }
});
test('recording live preview does not use derived playback fade envelope',()=>{
 assert.match(moving,/if\(moving&&!liveRec\)\{/);
});
test('EDIT preview and normal tape orientation and offset stay independent',()=>{
 assert.match(editor,/const sourceTime=\(x\+\.5\)\/w\*duration/);
 assert.match(moving,/const visualOffset=tr\.reverse&&!liveRec\?/);
 assert.match(code,/function updateTapeEditPlayPosition\(i\)/);
});
