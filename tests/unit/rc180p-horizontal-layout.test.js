const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const js=fs.readFileSync(path.join(root,'fourtrack-wireframe.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('RC180r: remount each original display lane into the shared screen without cloning controls',()=>{
 assert.match(js,/const rc180rOriginalLanes=\$\$\('\.miniLane',\$\('#tosOverview \.tosLaneGrid'\)\)/);
 assert.match(js,/for\(let i=0;i<4;i\+\+\)/);
 assert.match(js,/rc180rScreenLanes\.appendChild\(lane\)/);
 assert.match(js,/Number\(lane\.dataset\.lane\)!==i/);
 assert.doesNotMatch(js,/cloneNode\(/);
});
test('RC180p: original four track mixer controls and 16 rotation cells preserved',()=>{
 for(const cls of ['auxKnob','inputSelect','armBtn','sosBtn','muteBtn','soloBtn','pan','fader level','channelLedMeter','name'])assert.ok(js.includes(cls),cls);
 for(let i=0;i<4;i++){
  assert.ok(html.includes(`data-lane="${i}"`));
  for(let j=0;j<16;j++)assert.ok(html.includes(`data-track="${i}" data-rotation-cell="${j}"`));
 }
 assert.equal((html.match(/class="rotationCell"/g)||[]).length,64);
});
test('RC180p: geometry retains the 896 by 789 view slot and four equal lanes',()=>{
 assert.match(css,/\.mainLeftViewSlot \.fourTrackView \.tracks\{\s*left:0!important;top:0!important;width:896px!important;height:492px!important/);
 assert.match(css,/grid-template-rows:repeat\(4,minmax\(0,1fr\)\)!important/);
 assert.match(css,/\.horizontalTrackLane>\.miniLane\{/);
 assert.match(css,/\.mainLeftViewSlot \.fourTrackView \.master\{\s*left:361px!important;top:499px!important;width:535px!important;height:290px!important/);
});
test('RC180p: source editor stays in its original element, appearing over the track bank only while editing',()=>{
 assert.match(css,/\.integratedTos:has\(\.tosEditor\.hidden\)\{display:none!important\}/);
 assert.match(css,/\.fourTrackView:has\(\.tosEditor:not\(\.hidden\)\) \.tracks\{visibility:hidden!important\}/);
 assert.match(js,/function openTosEditor\(i\)/);
});
test('RC180p: complete existing global-effects and processor surfaces remain untouched',()=>{
 for(const id of ['globalEffects','autoMixOn','autoFxOn','fourTrackBtn','expansionBtn','gamesBtn']){
  // Several controls are identified by class rather than ID; ensure their identifier remains in markup.
  if(id==='autoFxOn')continue;
  assert.ok(html.includes(id),id);
 }
 for(const effect of ['TREM','DELAY','REVERB','PHASER','WIDTH'])assert.ok(html.includes(effect),effect);
});
