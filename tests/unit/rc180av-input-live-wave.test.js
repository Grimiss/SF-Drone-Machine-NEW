const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
test('input cannot mutate during REC or recording pause',()=>{
 assert.match(s,/\.inputSelect',el\)\.onclick=\(\)=>\{if\(recordingControlLocked\(\)\)return;const choices=inputChoices\(\),current=/);
 assert.match(s,/\['\.armBtn','\.sosBtn','\.inputSelect'\]\.forEach/);
 assert.match(s,/function recordingControlLocked\(\)\{return state\.transport==='RECORDING'\|\|recordingPaused\}/);
});
test('live display uses actual recorded PCM not captured microphone preview',()=>{
 assert.match(s,/getChannelData:c=>liveRec\.pcm\[c\]/);
 assert.match(s,/const liveRec=moving&&state\.transport==='RECORDING'\?activeRecorders\.get\(i\):null/);
 assert.match(s,/if\(rec\.samplesWritten===\(rec\.waveDrawnSamples\|\|0\)\)continue/);
 assert.match(s,/if\(now-recordWaveDrawTime\[i\]<120\)continue/);
 assert.match(s,/if\(liveRec\)liveRec\.waveDrawnSamples=liveRec\.samplesWritten/);
 assert.doesNotMatch(s,/getFloatTimeDomainData\(p\.data\)/);
});
test('PCM writer and capture signature continue to use existing functions',()=>{
 assert.match(s,/function writePcmFrame\(rec,incoming\)/);
 assert.match(s,/dst\[idx\]=rec\.overdub\?clamp\(\(dst\[idx\]\|\|0\)\+v\*\.85,-1,1\):v/);
 assert.match(s,/if\(!rec\.recordToken\)\{if\(!rec\.captureCutoff\)writePcmFrame\(rec,m\.channels\|\|\[\]\)/);
});
test('source gain only affects visual raster height and existing playback gain',()=>{
 assert.match(s,/const amp=Math\.min\(1,peak\*Math\.pow\(10,sourceDb\/20\)\)\*laneHeight\*\.47/);
 assert.match(s,/render\(\);drawTrackWave\(i\);if\(tosEditTrack===i\)drawInlineSourceEditor\(\);save\(\)/);
 assert.match(s,/const offset=\(\(\.5\+phase\)%1\+1\)%1\*r\.width/);
});
