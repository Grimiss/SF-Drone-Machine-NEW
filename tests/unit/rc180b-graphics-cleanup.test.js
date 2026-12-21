const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=path.resolve(__dirname,'../..');
const code=fs.readFileSync(path.join(base,'drone-games-runtime.js'),'utf8');
test('Reel Attack renders the existing Tape Attack ship without creating a duplicate',()=>{
 assert.match(code,/#alienDrawPlayer\(Math\.round\(p\.x\),Math\.round\(p\.y\)\)/);
 assert.match(code,/player:\{x:275,y:500,w:56,h:24,speed:300\}/);
});
test('Reel Attack uses three curved cutouts and a hub hole',()=>{
 const sprite=code.slice(code.indexOf('  #reelSprite('),code.indexOf('  #reelDraw()'));
 assert.match(sprite,/i<3/);
 assert.match(sprite,/bezierCurveTo/);
 assert.match(sprite,/quadraticCurveTo/);
 assert.match(sprite,/arc\(0,0,radius\*\.275/);
});
test('Shared Tape Arcade cleaned artwork remains packaged and shared',()=>{
 assert(fs.existsSync(path.join(base,'Assets/tape-arcade-block-reference.png')));
 assert.match(code,/this\.blockArtwork\.src = 'Assets\/tape-arcade-block-reference\.png'/);
 assert.match(code,/#blockDraw\(\)/);
 assert.match(code,/#alienDraw\(\)/);
 assert.match(code,/#reelDraw\(\)/);
});
