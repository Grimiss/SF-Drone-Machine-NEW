const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../..');const html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),css=fs.readFileSync(path.join(dir,'style.css'),'utf8'),js=fs.readFileSync(path.join(dir,'fourtrack-wireframe.js'),'utf8');
test('one structural slot contains 4-Track, Expansion, and Games as siblings',()=>{
 const a=html.indexOf('id="mainLeftViewSlot"'),b=html.indexOf('id="fourTrackView"'),c=html.indexOf('id="expansionSurface"'),d=html.indexOf('id="droneGamesSurface"'),end=html.indexOf('id="droneOverlay"');
 assert(a>=0&&a<b&&b<c&&c<d&&d<end);
 assert.match(css,/\.mainLeftViewSlot>\.fourTrackView,\.mainLeftViewSlot>\.expansionSurface,\.mainLeftViewSlot>\.droneGamesSurface\{position:absolute!important;inset:0!important;left:0!important;top:0!important;width:100%!important;height:100%!important/);
});
test('Games, Expansion, and 4-Track have mutually exclusive view state',()=>{
 assert.match(js,/function selectDroneView\(view\)/);
 assert.match(js,/fourTrackView\.classList\.toggle\('hidden',view!=='fourTrack'\)/);
 assert.match(js,/expansionSurface\.classList\.toggle\('hidden',view!=='expansion'\)/);
 assert.match(js,/if\(view==='games'\)gamesView\.enter\(\)/);
 assert.match(css,/\.mainLeftViewSlot>\.droneGamesSurface\.hidden\{display:none!important\}/);
});
test('shared view slot contains the five 4-Track panels and matching Expansion panels',()=>{
 for(const c of ['integratedTos','tracks','tape','transport','master'])assert.match(css,new RegExp('\\.fourTrackView \\.'+c+'\\{left:'));
 for(const c of ['expMetroSection','expLoopPlayback','expRecordingMode','expSpliceSection','expScrubPerf'])assert.match(css,new RegExp('\\.mainLeftViewSlot \\.'+c+'\\{left:'));
});
