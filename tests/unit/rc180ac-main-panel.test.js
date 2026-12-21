const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../..',n),'utf8');
const html=read('index.html'),css=read('style.css'),js=read('fourtrack-wireframe.js');
test('RC180ac keeps the established one-engine machine and mounts six lower peer panels',()=>{
 assert.match(html,/DM-P06R-PC04 · VISUAL CORRECTIONS · PC TEST/);
 assert.match(html,/upper\.append\(tape,mc,auto,scrub,fx,master\)/);
 assert.match(html,/combined\.classList\.add\('masterOutput'\)/);
 assert.match(html,/controls\.appendChild\(age\)/);
 assert.match(html,/const age=character\.querySelector\('\.knob\[data-label="AGE"\]'\)\.closest/);
 assert.match(css,/\.upper>\.toneRow\.tapeProcessing\{left:34px!important;width:205px!important/);
 assert.match(css,/\.upper>\.machineCharacterPanel\{left:244px!important;width:160px!important/);
 assert.match(css,/\.upper>\.automatronPanel\{left:409px!important;width:325px!important/);
 assert.match(css,/\.upper>\.scrubPanel\{left:739px!important;width:110px!important/);
 assert.match(css,/\.upper>\.globalEffects\{left:854px!important;width:300px!important/);
 assert.match(css,/\.upper>\.masterOutput\{left:1159px!important;width:101px!important/);
});
test('global Machine Character knobs write only RC180ab global processor state',()=>{
 assert.match(js,/state\.machineCharacter\[key\]=v;applyRackParams\(\);save\(\)/);
 assert.match(js,/state\.machineCharacter\[onKey\]=!state\.machineCharacter\[onKey\]/);
 assert.match(js,/state\.character\.age=v;state\.machineCharacter\.age=v/);
 assert.match(html,/data-mc-on/);
 assert.doesNotMatch(html,/data-exp-control="mic"|data-exp-control="speaker"|data-sim-toggle/);
 assert.doesNotMatch(js,/\$\$\('\.expSimMini'\)/);
 assert.match(js,/TrackCharacterDSP\.createProcessor\(audioCtx,charGain,'mic'/);
 assert.match(js,/TrackCharacterDSP\.createProcessor\(audioCtx,machineMic\.output,'speaker'/);
});
test('Automatron Settings contents migrated to main surface with original state and authority',()=>{
 assert.doesNotMatch(html,/id="automatronSettingsBtn"/);
 assert.doesNotMatch(js,/function openAutomatronSettings/);
 for(const item of ['data-mix-elig','data-mix-track','data-fx-elig','data-fx-count','data-aux-monitor','data-auto-fx-status'])assert.ok(js.includes(item),item);
 assert.match(js,/state\.autoEligibility\.mix\[Number\(el\.dataset\.mixTrack\)\]\[el\.dataset\.mixElig\]=el\.checked/);
 assert.match(js,/state\.autoEligibility\.fx\[el\.dataset\.fxElig\]=el\.checked/);
 assert.match(js,/state\.autoFx\.countMode=el\.dataset\.fxCount/);
});
test('new hardware rack remains view-specific with fixed geometry and no new DSP graph',()=>{
 assert.match(css,/top:634px!important;height:290px!important/);
 assert.match(css,/machine:has\(#fourTrackView\.hidden\)/);
 assert.match(css,/height:849px!important;top:75px!important/);
 assert.match(html,/\.upper\.append|upper\.append/);
 assert.match(js,/machineSpeaker\.output\.connect\(tremIn\)/);
 assert.match(js,/state\.autoEligibility\.mix/);
});
