const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=fs.readFileSync(path.join(root,'visual/transport-metronome-settings.js'),'utf8');
const css=fs.readFileSync(path.join(root,'visual/transport-metronome-settings.css'),'utf8');
test('transport SETTINGS has a single existing authoritative metronome control set',()=>{
 for(const id of ['expBpm','expTapTempo','expEnterTempo','expMetVol','expMetVolReadout']){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 }
 assert.match(html,/class="expHardwareSection expMetroSection"/);
 assert.match(js,/appendChild\(panel\)/);
 assert.match(js,/panel\.classList\.remove\('expMetroSection'\)/);
});
test('transport SETTINGS opens and closes a dedicated dialog without altering the transport toggles',()=>{
 assert.match(js,/settings\.addEventListener\('click'/);
 assert.match(js,/aria-modal=\\?"true/);
 assert.match(js,/event\.key==='Escape'/);
 assert.match(html,/id="mainCountIn"/);
 assert.match(html,/id="mainMetronome"/);
 assert.match(css,/\.transportMetroDialog\.hidden/);
});
test('original metronome handlers and shared state remain in the controller',()=>{
 const controller=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
 for(const name of ['expTapTempo','expEnterTempo','expMetVol','data-count-bars','data-count-meter'])assert.ok(controller.includes(name),name);
 assert.doesNotMatch(js,/state\.tos\s*=/);
});
