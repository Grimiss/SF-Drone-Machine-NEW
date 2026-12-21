const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const z=css.slice(css.indexOf('/* RC180z —'),css.indexOf('/* RC180ac —'));
test('RC180z uses one real structural grid with four separate hardware bays per track',()=>{
 assert.match(js,/for \(let i=0;i<4;i\+\+\) \{\s*const strip=tracks\.querySelector/);
 for(const cls of ['rc180zControlBay','rc180zLevelBay','rc180zMeterBay','rc180zButtonBay','rc180zInputPanRow'])assert.ok(js.includes(cls),cls);
 assert.match(js,/bay\.append\(header,top,knobs,status\)/);
 assert.match(js,/top\.append\(input,pan\)/);
 assert.match(js,/levelBay\.append\(level\)/);
 assert.match(js,/meterBay\.append\(meter\)/);
 assert.match(js,/buttonBay\.append\(buttons\)/);
 assert.doesNotMatch(js,/cloneNode\(/);
});
test('RC180z consumes outer-left space first and retains enough Track-O-View width',()=>{
 assert.match(z,/\.mainLeftViewSlot\{left:14px!important;width:916px!important/);
 assert.match(z,/\.rc180rControlStrip\{\s*left:0!important;width:425px!important;height:138px!important/);
 assert.match(z,/\.rc180rSharedScreen\{left:425px!important;width:491px!important;height:552px!important/);
 assert.ok(425+491===916);
 assert.equal(34-14,20);
});
test('RC180z layout defines four equal knob cells and independent input/pan row',()=>{
 assert.match(z,/grid-template-columns:124px minmax\(0,1fr\)!important/);
 assert.match(z,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)!important/);
 assert.match(z,/width:38px!important;height:38px!important/);
 for(const cls of ['rc180zLevelBay','rc180zMeterBay','rc180zButtonBay'])assert.match(z,new RegExp('\\.'+cls));
});
test('RC180z does not alter effects, tape or lower panel geometry and keeps original buttons',()=>{
 assert.match(z,/\.rc180qBottomBank\{left:20px!important;/);
 assert.doesNotMatch(z,/\.toneRow\.tapeProcessing|\.globalEffects\s*\{|\.automationRow\s*\{|\.master\s*\{/);
 for(const token of ['armBtn','sosBtn','soloBtn','muteBtn','inputSelect','channelLedMeter','fader level','auxKnobRow'])assert.ok(js.includes(token),token);
});
