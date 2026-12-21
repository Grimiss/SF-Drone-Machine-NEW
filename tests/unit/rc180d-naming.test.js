const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const game=read('drone-games.js'),runtime=read('drone-games-runtime.js'),ui=read('index.html'),wire=read('fourtrack-wireframe.js');
test('official Games names are used by visible menu, guides and HUD',()=>{
 for(const name of ['WALL OF SOUND','TAPE ATTACK','NEW WAVE'])assert(game.includes(name));
 assert.match(runtime,/fillText\('WALL OF SOUND'/);
 assert.match(runtime,/fillText\('TAPE ATTACK'/);
 assert.match(runtime,/fillText\('NEW WAVE'/);
 assert.match(game,/const IDS=\['block','alien','mushroom','adventure'\]/);
});
test('all live scope headings have official names without changing DSP interfaces',()=>{
 for(const name of ['FILTOSCILL','DELOMETER','UFX-A-SCOPE'])assert(ui.includes('>'+name+'</b>'));
 assert.match(wire,/FILTOSCILL — FILTER MOVEMENT/);
 assert.match(wire,/state\.oscillifilter/);
 assert.match(wire,/SoundFactoryEfexascope/);
 assert(ui.includes('AUTOMATRON</div>'));assert(!ui.includes('id="automatronSettingsBtn"'));
});
