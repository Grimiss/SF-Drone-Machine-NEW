const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=f=>fs.readFileSync(path.resolve(__dirname,'../../',f),'utf8');
test('shared FX meter analyser branch remains attached to permanently connected stereo return',()=>{
 const wire=src('fourtrack-wireframe.js');
 assert.match(wire,/sharedFxLabAudio\.output\.connect\(rackInput\)/);
 assert.doesNotMatch(wire,/sharedFxLabAudio\.output\.disconnect\(\)/);
 const engine=src('fxlab-phase1.js');
 assert.match(engine,/meter\(inputMeterBus,'input'\)/);
 assert.match(engine,/meter\(output,'output'\)/);
});
test('28-segment full-height meter controls and independent per-channel peak reads',()=>{
 const ui=src('fxlab-phase1-ui.js'),css=src('fxlab-phase1.css'),engine=src('fxlab-phase1.js');
 assert.match(ui,/const meterSegments=28/);
 assert.match(css,/\.sfFxLeds\{height:350px!important/);
 assert.match(css,/\.sfFxOutputLevel\{height:350px!important/);
 assert.match(engine,/attachMeters\(input,'input'\)/);
 assert.match(engine,/attachMeters\(output,'output'\)/);
 assert.match(engine,/postFx\.connect\(active\)\.connect\(outputFader\)/);
 assert.match(engine,/input\.connect\(bypass\)\.connect\(outputFader\)/);
 assert.match(engine,/outputFader\.connect\(output\)/);
});
test('v1.4 post-pan AUX3 tap preserves the original pan stage',()=>{
 const wire=src('fourtrack-wireframe.js');
 assert.match(wire,/trackOut\.connect\(rotationGain\)/);
 assert.match(wire,/rotationGain\.connect\(gain\)\.connect\(pan\.input\)/);
 assert.match(wire,/insert\.output\.connect\(shared\.inputs\[i\]\)/);
});
