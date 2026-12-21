const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('RC180r has one screen and one container for all four original waveform lanes',()=>{
 assert.match(js,/document.createElement\('section'\)/);
 assert.match(js,/rc180rScreen.className='rc180rSharedScreen'/);
 assert.match(js,/rc180rScreenLanes.appendChild\(lane\)/);
 assert.match(js,/tracks.appendChild\(rc180rScreen\)/);
 assert.equal((html.match(/class="miniLane" data-lane=/g)||[]).length,4);
 assert.equal((html.match(/class="tosWave"/g)||[]).length,4);
 assert.doesNotMatch(js,/cloneNode\(/);
});
test('RC180r keeps one full set of controls for each hardware strip and display lane',()=>{
 for(const selector of ['inputSelect','pan','auxKnob','armBtn','sosBtn','soloBtn','muteBtn','fader level','channelLedMeter'])assert.ok(js.includes(selector),selector);
 for(let i=0;i<4;i++){
  assert.ok(html.includes(`data-lane="${i}"`));
  for(let j=0;j<16;j++)assert.ok(html.includes(`data-track="${i}" data-rotation-cell="${j}"`));
 }
 assert.equal((html.match(/class="rotationCell"/g)||[]).length,64);
});
test('RC180r shares a continuous background and exactly three printed separators',()=>{
 assert.match(css,/\.rc180rScreenLanes\{[\s\S]*?grid-template-rows:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/\.rc180rScreenLanes>\.miniLane:not\(:last-child\)::after/);
 assert.match(css,/background:transparent!important/);
 assert.match(css,/border:0!important/);
});
test('RC180r leaves transport, effects, automation and main panel order in place',()=>{
 for(const x of ['rc180qBottomBank','globalEffects','automationRow','master','processColumn','tapeProcessing','integratedTos'])assert.ok(js.includes(x)||html.includes(x),x);
 assert.match(css,/\.rc180qBottomBank>\.globalEffects/);
 assert.match(css,/\.rc180qBottomBank>\.automationRow/);
 assert.match(css,/\.rc180qBottomBank>\.master/);
});
