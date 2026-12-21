const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync(require('node:path').join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
test('STAB-02 discards hidden visual work while retaining authoritative transport, automation and scrub updates',()=>{
 assert.match(src,/snap=transportSnapshot\(began\)/);
 assert.match(src,/runAutoMix\(dt\);tickScrubPerformance\(dt,snap\)/);
 assert.match(src,/if\(stab02Visible\(\)\)\{updateRecordingWavePreviews\(\);updateTime\(\);animateMeters\(\);drawAux1Scopes\(\);updateTapeActivityLeds\(\)\}/);
 assert.match(src,/dt=Math\.min\(\.15,Math\.max\(0,/);
});
test('STAB-02 restores only current visual state and does not suspend the AudioContext on visibility changes',()=>{
 const block=src.match(/document\.addEventListener\('visibilitychange',[\s\S]*?\n\}\);/);
 assert.ok(block);
 assert.match(block[0],/lastTick=begin/);
 assert.match(block[0],/setTimeout\(stab02VisualRefresh,80\)/);
 assert.doesNotMatch(block[0],/\.suspend\(|stopPlaybackAudio\(|setTransport\(/);
});
test('STAB-02 preserves direct button dispatch and bounded diagnostics',()=>{
 assert.match(src, /\$\('#stop'\)\.onclick=\(\)=>stab02Command\('STOP',\(\)=>commandStop\(\)\)/);
 assert.match(src,/\$\('#pause'\)\.onclick=\(\)=>stab02Command\('PAUSE',\(\)=>commandPause\(\)\)/);
 assert.match(src,/if\(list\.length>120\)list\.shift\(\)/);
});
