const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const ui=fs.readFileSync('fxlab-phase1-ui.js','utf8'),css=fs.readFileSync('fxlab-phase1.css','utf8');
test('each v1.3 meter has a single combined-channel LED bar, without audio summing',()=>{
 assert.match(ui,/for\(const label of \['PEAK'\]\)/);
 assert.match(ui,/Math\.max\(0,Number\(channels\[0\]\)\|\|0,Number\(channels\[1\]\)\|\|0\)/);
 assert.doesNotMatch(ui,/caption\.textContent=label/);
});
test('output gain retains live readout and full-height slider without printed scale',()=>{
 assert.match(ui,/sfFxOutputLevelValue/);
 assert.doesNotMatch(ui,/<small class="sfFxLevelMarks">/);
 assert.match(css,/\.sfFxOutputLevel\{height:350px!important/);
});
test('FX Lab engine retains independent stereo metering and post-bypass fader',()=>{
 const engine=fs.readFileSync('fxlab-phase1.js','utf8');
 assert.match(engine,/attachMeters\(input,'input'\)/);
 assert.match(engine,/attachMeters\(output,'output'\)/);
 assert.match(engine,/postFx\.connect\(active\)\.connect\(outputFader\)/);
 assert.match(engine,/input\.connect\(bypass\)\.connect\(outputFader\)/);
 assert.match(engine,/outputFader\.connect\(output\)/);
});
