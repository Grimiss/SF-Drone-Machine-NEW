const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
test('RC180s retains original controls without a copied effect/tape panel',()=>{
  assert.equal((html.match(/class="toneRow tapeProcessing"/g)||[]).length,1);
  assert.equal((html.match(/class="rackPanel effects globalEffects"/g)||[]).length,1);
  assert.equal((html.match(/class="effectCell"/g)||[]).length,5);
  assert.equal((html.match(/class="fxFader"/g)||[]).length,5);
  assert.equal((html.match(/class="frsBtn/g)||[]).length,3);
});
test('RC180s performs a DOM move, not a clone',()=>{
  assert.match(html,/process\.appendChild\(effects\)/);
  assert.match(html,/bank\.insertBefore\(tapeProcessing,bank\.firstChild\)/);
  assert.doesNotMatch(html,/cloneNode\(/);
});
test('RC180s tape and effects occupy opposite physical slots',()=>{
  assert.match(css,/\.rc180qBottomBank>\.toneRow\.tapeProcessing\{[\s\S]*?width:365px!important;height:290px!important/);
  assert.match(css,/\.processColumn>\.globalEffects\{[\s\S]*?width:319px!important;height:352px!important/);
});
test('RC180s preserves all five effect faders and two global macros',()=>{
  for(const label of ['TREM ON','DELAY ON','REVERB ON','PHASER ON','WIDTH ON','GLOBAL INTENSITY','GLOBAL SPEED OVERRIDE'])assert.ok(html.includes(label),label);
});
test('RC180s exposes a full FRS content row',()=>{
  assert.match(css,/\.processColumn>\.transport\{[\s\S]*?grid-template-rows:29px 32px 28px minmax\(0,1fr\)!important/);
  assert.match(css,/\.processColumn>\.transport \.frsSection\{[\s\S]*?grid-template-rows:14px 29px 27px!important/);
});
