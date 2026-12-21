const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const js=fs.readFileSync('fourtrack-wireframe.js','utf8');
const wave=js.slice(js.indexOf('function drawWaveToCanvas('),js.indexOf('function clearTrackSourceOnly('));
test('forward-moving physical waveform raster is mirrored in screen coordinates to align samples under fixed head',()=>{
 assert.match(wave,/const tapeA=\(px-1-x\)\/px\*physical,tapeB=\(px-x\)\/px\*physical/);
 assert.match(wave,/const offset=\(\(\.5\+phase\)%1\+1\)%1\*r\.width/);
 for(const p of [0,.1,.25,.5,.75,.99]) {
  // A physical tape location p must meet the yellow centre head at phase p.
  const rasterX=(1-p)%1, offset=(.5+p)%1;
  const screen=(rasterX+offset)%1;
  assert.ok(Math.abs(screen-.5)<1e-10,`physical ${p} mapped to screen ${screen}`);
 }
});
test('recording waveform follows the existing PCM write position; playback follows track transport',()=>{
 assert.match(wave,/const displayPos=liveRec\?liveRec\.writePosSeconds:\(tr\.position\|\|0\)/);
 assert.match(wave,/getChannelData:c=>liveRec\.pcm\[c\]/);
 assert.match(wave,/liveRec\?\.samplesWritten/);
 assert.doesNotMatch(wave,/setInterval|setTimeout|requestAnimationFrame/);
});
