const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const start=src.indexOf('  if(liveSequential){',src.indexOf('function drawWaveToCanvas'));
const end=src.indexOf('  const b=liveRec?',start);
const preview=src.slice(start,end);
test('new Polyloop preview uses accepted sequential frames, not a compatibility loop',()=>{
 assert.match(preview,/liveSequential\.acceptedFrameCount/);
 assert.match(preview,/liveSequential\.pcm/);
 assert.doesNotMatch(preview,/loopSamples|loopLength|effectiveLoop|writeSample|performance\.now/);
});
test('new Polyloop preview scrolls samples right from stationary centre head',()=>{
 assert.match(preview,/headX=r\.width\*\.5/);
 assert.match(preview,/count-ageEnd/);
 assert.match(preview,/count-ageStart/);
 assert.match(preview,/x=Math.floor\(headX\);x<px/);
 assert.match(preview,/x-headX/);
 assert.doesNotMatch(preview,/x\*span|from\s*%/);
});
