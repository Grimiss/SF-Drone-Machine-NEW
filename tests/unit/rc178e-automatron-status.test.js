const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
test('AUTOMA-TRON readouts appear once beneath both rate banks',()=>{
 for(const id of ['autoMixStatus','autoFxMainStatus'])assert.equal((html.match(new RegExp(`id="${id}"`,'g'))||[]).length,1);
 assert.match(html,/<div class="autoRates">[\s\S]*?<div class="autoStatus" id="autoMixStatus"/);
 assert.match(html,/<div class="autoRates">[\s\S]*?<div class="autoStatus" id="autoFxMainStatus"/);
});
test('status reporting only reads automation state and honours override/suspend',()=>{
 const body=js.slice(js.indexOf('function refreshAutomatronStatuses('),js.indexOf('function runAutoMix('));
 assert.match(body,/protectedUntil\.values\(\)/);
 assert.match(body,/fx\.manualUntil/);
 assert.match(body,/fx\?\.suspended\?'SUSPENDED'/);
 assert.match(body,/moves\.size>0/);
 assert.doesNotMatch(body,/\.write\(|\.apply\(|\.tick\(|\.setEnabled\(/);
 assert.match(css,/\.globalEffects \.autoStatus/);
});
