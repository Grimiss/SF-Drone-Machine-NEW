const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const sf=read('fourtrack-wireframe.js'),games=read('drone-games.js');
test('games status is authoritative in both normal status refresh and FX callback',()=>{
 assert.match(sf,/const status=gamesAutoFxDisplayStatus\(\)\|\|\(/);
 assert.match(sf,/const text=gamesAutoFxDisplayStatus\(\)\|\|\(/);
 assert.match(sf,/return gamesView\.mode==='game'&&!!gamesView\.runtime\.game\?\.running\?'GAME OVERRIDE':'ACTIVE'/);
});
test('mix controls invoke existing tape commands and do not invoke game pause',()=>{
 assert.match(sf,/onMixPlay:\(\)=>commandPlay\(\),onMixPause:\(\)=>commandPause\(\)/);
 assert.match(games,/if\(action==='mix-play'\)\{this\.onMixPlay\(\);return\}/);
 assert.match(games,/if\(action==='mix-pause'\)\{this\.onMixPause\(\);return\}/);
 assert.match(games,/data-gaction="mix-play"/);
 assert.match(games,/data-gaction="mix-pause"/);
 assert.match(games,/e\.stopImmediatePropagation\(\)/);
});
