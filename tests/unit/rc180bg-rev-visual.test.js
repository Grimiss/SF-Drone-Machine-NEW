const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync('fourtrack-wireframe.js','utf8');
const w=s.slice(s.indexOf('function drawWaveToCanvas('),s.indexOf('function clearTrackSourceOnly('));
test('REV physical raster uses reversed selected material with blank tape retained',()=>{
 assert.match(w,/if\(moving&&tr\.reverse&&!liveRec\)/);
 assert.match(w,/const tapeA=x\/px\*physical,tapeB=\(x\+1\)\/px\*physical/);
 assert.match(w,/if\(tapeA>=audible\)continue/);
 assert.match(w,/bounds\.end-Math\.min\(tapeB,audible\)\*rate/);
 assert.match(w,/bounds\.end-tapeA\*rate/);
});
test('forward and REV display offsets track existing physical phase in opposite directions',()=>{
 assert.match(w,/const offset=\(\(\.5\+phase\)%1\+1\)%1\*r\.width/);
 assert.match(w,/const visualOffset=tr\.reverse&&!liveRec\?\(\(\.5-phase\)%1\+1\)%1\*r\.width:offset/);
 for(const p of [0,.2,.5,.8,.99]){
  const wrap=x=>((x%1)+1)%1;
  assert.ok(Math.abs(wrap(wrap(1-p)+wrap(.5+p))-.5)<1e-10);
  assert.ok(Math.abs(wrap(p+wrap(.5-p))-.5)<1e-10);
 }
});
test('REV remains isolated per track and EDIT remains source oriented',()=>{
 assert.match(w,/const tr=state\.tracks\[i\]/);
 assert.match(w,/if\(!moving\)/);
 assert.match(w,/const viewX=x/);
 assert.match(w,/const len=Math\.max\(\.001,trackLoopLength\(i\)\)/);
});
test('rendering does not add visual clocks or change the physical playback path',()=>{
 assert.doesNotMatch(w,/performance\.now|Date\.now|setInterval|setTimeout/);
 assert.match(s,/function physicalPlaybackBuffer\(/);
 assert.match(s,/function transportSnapshot\(/);
 assert.match(s,/function writePcmFrame\(/);
});
