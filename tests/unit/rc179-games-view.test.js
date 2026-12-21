const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const view=read('drone-games.js'),engine=read('drone-games-runtime.js'),html=read('index.html'),wire=read('fourtrack-wireframe.js'),css=read('style.css');
test('Games is a Drone Machine view and leaves existing live mixer/transport untouched',()=>{
 assert.match(html,/id="gamesBtn">GAMES/);assert.match(html,/id="droneGamesSurface"/);
 assert.match(wire,/gamesView\.enter\(\)/);assert.match(wire,/gamesView\.leave\(\)/);
 assert.doesNotMatch(view,/commandPlay|commandStop|startPlaybackAudio|createMediaElementSource/);
});
test('donor three mature games are present in one runtime without a second mixer',()=>{
 assert.match(engine,/if \(id === 'alien'\) return/);assert.match(engine,/if \(id === 'mushroom'\) return/);assert.match(engine,/#blockUpdate\(dt\)/);
 assert.match(engine,/class GameRuntime/);assert.doesNotMatch(view,/playbackNodes|\.gain\.value|\.pan\.value/);
});
test('Games menu and all game phases use one fixed 4:3 viewport',()=>{
 assert.match(css,/\.droneCrtViewport\{[^}]*aspect-ratio:4\/3/);
 assert.match(html,/id="droneCrtViewport"/);
 for(const mode of ["this.mode==='menu'","this.mode==='adventure'","this.mode==='loader'","this.mode==='loop'","this.mode==='game'"])assert.ok(view.includes(mode));
});
test('Games preserves donor menu cards and every required loader asset',()=>{
 for(const id of ['block-buster','alien-attack','mushroom-run','adventure-mode'])assert.ok(fs.existsSync(path.join(root,'donor-games/games/rc188',`${id}-card${id==='adventure-mode'?'':'-square'}.png`)));
 for(const id of ['BLOCKBUSTER','ALIENATTACK','MUSHROOMRUN'])assert.ok(fs.existsSync(path.join(root,'donor-games/video/loaders',`D8M4_GAME_${id}_LOADING.mp4`)));
 assert.match(view,/load-on/);assert.match(view,/load-off/);assert.match(view,/startLoaderLoop/);assert.match(view,/this\.loaderIndex=\(this\.loaderIndex\+1\)%3/);
});
test('Adventure preserves donor welcome story and offers menu return',()=>{
 for(const phrase of ['tranquil planet AMBIENT','evil humanoid robots','chill them out','our only hope'])assert.ok(view.includes(phrase));
 assert.match(view,/data-gaction="back">GAME MODE/);
});
test('Donor progressive gameplay runs 5% faster per level and FRS remains sourced from current machine',()=>{
 assert.match(engine,/\* 0\.05/);assert.match(view,/frs:String\(this\.readState\(\)\.frs/);
});
test('Game hits no longer drive Auto Mix; special events retain Efexascope route',()=>{
 assert.doesNotMatch(view,/this\.autoMix\(\)\?\.gameEvent\(e\.colour\)/);
 assert.match(view,/this\.onColourHit\(e\.colour\)/);
 assert.match(view,/this\.efexascope\(\)/);assert.match(view,/engine\?\.trigger\?\.\(\)/);
 assert.match(read('auto-mix-engine.js'),/this\.eligible\(index,k,t\)/);
});
test('Game input capture shields global transport shortcuts including E and Space',()=>{
 assert.match(view,/addEventListener\('keydown',this\.keyDown,true\)/);
 assert.match(view,/e\.stopImmediatePropagation\(\)/);
 assert.match(view,/k==='e'\|\|k==='E'\|\|k==='\*'/);
 assert.match(view,/this\.runtime\.togglePause\(\)/);
});
