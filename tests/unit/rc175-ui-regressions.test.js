const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const root=path.join(__dirname,'..','..');
test('Delometer expanded UI contains upper panel, stationary CRT and lower panel',()=>{
  const h=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const u=h.indexOf('class="deloUpper"'),c=h.indexOf('class="deloCrtWrap"'),l=h.indexOf('class="deloLower"');
  assert.ok(u>0&&c>u&&l>c);
});
test('Delometer expansion remains in modulation column and does not alter sidebar geometry',()=>{
  const c=fs.readFileSync(path.join(root,'style.css'),'utf8');
  assert.match(c,/scopeStack\.deloExpanded[\s\S]*?left:1270px!important;top:75px!important;[\s\S]*?width:275px!important;height:789px!important/);
  assert.match(c,/nav\{[\s\S]*?left:1552px!important;top:75px!important;[\s\S]*?width:96px!important;height:789px!important/);
});
test('Track-O-View uses the authoritative track colour array for recorded and live waveforms',()=>{
  const j=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
  const hits=(j.match(/g\.strokeStyle=colours\[i\]/g)||[]).length;
  assert.ok(hits>=1);
  assert.match(j,/const liveRec=moving&&state.transport==='RECORDING'\?activeRecorders.get\(i\):null/);
  assert.match(j,/const colours=\['#d95757','#5ebf75','#5a8fd8','#d6c24f'\]/);
});
test('AUX1 and AUX2 remain separate track controls',()=>{
  const j=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
  assert.match(j,/data-control="osc"/);assert.match(j,/data-control="modo"/);
  assert.match(j,/connectAux1FromTrack/);assert.match(j,/connectAux2FromTrack/);
});
