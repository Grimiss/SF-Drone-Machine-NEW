const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),get=n=>fs.readFileSync(path.join(root,n),'utf8');
const js=get('drone-games.js'),css=get('style.css'),html=get('index.html');
test('Games uses Expansion first-two-column mapped boundary without independent scale',()=>{
 assert.match(css,/\.droneGamesSurface\{left:34px!important;top:75px!important;width:896px!important;height:789px!important/);
 assert.match(css,/\.droneCrtViewport\{aspect-ratio:4\/3!important/);
 assert.match(css,/transform:none!important;pointer-events:auto!important/);
});
test('donor cassette guide covers and unfolded J-card are packaged',()=>{
 for(const n of ['d84m-guide.png','d84m-guide-unfolded.png','block-buster-guide.png','alien-attack-guide.png','mushroom-run-guide.png','user-guides-header.png'])assert(fs.existsSync(path.join(root,'donor-games/manuals',n)),n);
 assert.match(js,/this.mode==='guides'/);assert.match(js,/this.mode==='guide'/);assert.match(js,/data-gaction="guide-back"/);
});
test('single Games input owner maps held Z/X and captures Space ahead of transport',()=>{
 assert.match(js,/z:'left',Z:'left',x:'right',X:'right'/);
 assert.match(js,/window.addEventListener\('keydown',this.keyDown,true\)/);
 assert.match(js,/window.addEventListener\('keyup',this.keyUp,true\)/);
 assert.match(js,/e.stopImmediatePropagation\(\)/);
 assert.match(js,/this.runtime.setKey\(gameKey,pressed\)/);
 assert.match(js,/this.releaseKeys\(\)/);
 assert.match(html,/DM-P06R-PC04 · VISUAL CORRECTIONS · PC TEST/);
});
