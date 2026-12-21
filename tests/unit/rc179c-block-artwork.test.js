const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const runtime=fs.readFileSync(path.join(root,'drone-games-runtime.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'drone-games.js'),'utf8');
test('Block Buster renders five cassette rows red green blue yellow cyan from bottom up',()=>{
 assert.match(runtime,/const cols=10,rows=5,w=49,h=28/);
 assert.match(runtime,/rowTypes=\['cyan','yellow','blue','green','red'\]/);
 assert.match(runtime,/c===4\|\|c===5/);
 assert.match(runtime,/#blockCassette\(/);
});
test('Block Buster 4:3 artwork and side HUD are integrated without changing other games',()=>{
 assert(fs.existsSync(path.join(root,'Assets/tape-arcade-block-reference.png')));
 assert.match(runtime,/blockArtwork\.src = 'Assets\/tape-arcade-block-reference.png'/);
 assert.match(runtime,/c\.fillText\(String\(g\.score\)\.padStart\(6,'0'\)/);
 assert.match(ui,/const tallGame=this\.gameId==='block'\|\|this\.gameId==='alien'/);
});
