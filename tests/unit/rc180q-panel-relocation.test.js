const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const baseline=fs.readFileSync(path.join(root,'RC180p_CONTROL_INVENTORY.json'),'utf8');
test('RC180q moves originals, not clones, into three bottom panels and tape processing column',()=>{
  assert.match(html,/process\.insertBefore\(tape,process\.firstElementChild\)/);
  assert.match(html,/process\.insertBefore\(transport,process\.querySelector\('\.toneRow'\)\)/);
  assert.match(html,/bottom\.appendChild\(fx\);\s*bottom\.appendChild\(automation\);\s*bottom\.appendChild\(master\)/);
  assert.doesNotMatch(html,/cloneNode\(/);
});
test('RC180q maintains four integrated horizontal lanes, existing 16 rotations and complete FX',()=>{
  assert.match(css,/\.tracks\{\s*left:0!important;top:0!important;width:896px!important;height:492px!important/);
  assert.equal((html.match(/class="rotationCell"/g)||[]).length,64);
  assert.equal((html.match(/class="effectCell"/g)||[]).length,5);
  assert.equal((html.match(/class="fxFader"/g)||[]).length,5);
  assert.ok(baseline.length>100);
});
test('RC180q bottom placement remains fixed and ordered',()=>{
  assert.match(css,/\.rc180qBottomBank\{\s*position:absolute!important;left:0!important;top:499px!important;/);
  for(const [name,x,width] of [['globalEffects',0,365],['automationRow',371,241],['master',618,278]]){
    const pattern=new RegExp(`\\.rc180qBottomBank>\\.${name}\\{`,'g');
    let match,last=-1;while((match=pattern.exec(css))!==null)last=match.index;
    assert.ok(last>0,name);const block=css.slice(last,css.indexOf('}',last));
    assert.ok(block.includes(`left:${x===0?"0":x+"px"}!important`),name+' x');
    assert.ok(block.includes(`width:${width}px!important`),name+' width');
  }
});
test('RC180q processing column order: mechanism, transport, tape type/character/condition',()=>{
  for(const [name,y] of [['tape',75],['transport',286],['toneRow',512]]){
    const pattern=new RegExp(`\\.processColumn \\.${name}\\{[^}]*top:${y}px!important`);
    assert.match(css,pattern,name);
  }
  for(const marker of ['TAPE TYPE','TAPE CHARACTER','TAPE CONDITION','COUNT-IN','METRONOME'])assert.ok(html.includes(marker),marker);
});
test('RC180q preserves scope and sidebar identifiers and original control IDs',()=>{
  for(const marker of ['FILTOSCILL','DELOMETER','UFX-A-SCOPE','SOUND<br>FACTORY','autoMixOn','autoFxOn','globalFxIntensity','globalFxSpeed','masterVolumeFader','masterMute'])assert.ok(html.includes(marker),marker);
  for(const id of ['autoMixOn','autoFxOn','globalFxIntensity','globalFxSpeed','masterVolumeFader','masterMute'])assert.equal((html.match(new RegExp(`id="${id}"`,'g'))||[]).length,1,id);
});
