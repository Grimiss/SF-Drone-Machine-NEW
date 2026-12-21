const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require('node:path').resolve(__dirname,'../../fourtrack-wireframe.js'),'utf8');
const html=fs.readFileSync(require('node:path').resolve(__dirname,'../../index.html'),'utf8');
const css=fs.readFileSync(require('node:path').resolve(__dirname,'../../style.css'),'utf8');
const fn=(s)=>{const m=src.match(new RegExp('function '+s+'\\([^)]*\\)\\{[^}]*\\}'));assert.ok(m);return m[0]};
test('recording lock follows active REC and paused recording; STOP releases lock',()=>{
  const ctx={state:{transport:'STOPPED'},recordingPaused:false};
  vm.runInNewContext(fn('recordingControlLocked')+';this.check=recordingControlLocked;',ctx);
  assert.equal(ctx.check(),false);
  ctx.state.transport='RECORDING';assert.equal(ctx.check(),true);
  ctx.state.transport='PAUSED';ctx.recordingPaused=true;assert.equal(ctx.check(),true);
  ctx.recordingPaused=false;ctx.state.transport='STOPPED';assert.equal(ctx.check(),false);
});
test('both ARM and SOS event handlers guard latched recording state before mutation',()=>{
 const arm=src.match(/\$\('\.armBtn',el\)\.onclick=async\(\)=>\{([^}]+)\}/);
 const sos=src.match(/\$\('\.sosBtn',el\)\.onclick=\(\)=>\{([^}]+)\}/);
 assert.ok(arm);assert.ok(sos);
 assert.match(arm[1],/^if\(recordingControlLocked\(\)\)return;tr\.arm=!tr\.arm;/);
 assert.match(sos[1],/^if\(recordingControlLocked\(\)\)return;tr\.sos=!tr\.sos;/);
});
test('syncTrack disables both controls based on transport lock, preserving pressed state',()=>{
 assert.match(src,/\['\.armBtn','\.sosBtn','\.inputSelect'\]\.forEach\(selector=>/);
 assert.match(src,/button\.disabled=recordingControlLocked\(\)/);
 assert.match(src,/\['\.muteBtn',tr\.mute\],\['\.soloBtn',tr\.solo\],\['\.armBtn',tr\.arm\],\['\.sosBtn',tr\.sos\]/);
 assert.match(src,/syncRecordingControlLocks\(\)/);
 assert.match(css,/\.track \.armBtn:disabled,\.track \.sosBtn:disabled/);
 assert.match(html,/DM-P06R-PC04 · VISUAL CORRECTIONS · PC TEST/);
});
test('the recorder still snapshots SOS into rec.overdub and uses the existing PCM write mode',()=>{
 assert.match(src,/overdub:!!tr\.sos/);
 assert.match(src,/rec\.overdub\s*\?/);
 assert.match(src,/if\(!rec\.recordToken\)\{if\(!rec\.captureCutoff\)writePcmFrame\(rec,m\.channels\|\|\[\]\)/);
});
