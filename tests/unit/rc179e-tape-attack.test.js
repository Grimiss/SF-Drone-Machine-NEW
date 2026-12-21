const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const rt=fs.readFileSync(path.join(root,'drone-games-runtime.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'drone-games.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
test('Tape Attack builds exactly 45 cassettes in five RGBYC rows with centre magenta',()=>{
  assert.match(rt,/const cols=9,rows=5,w=32,h=18/);
  assert.match(rt,/rowTypes=\['cyan','yellow','blue','green','red'\]/);
  assert.match(rt,/type:\(c===4\)\?'magenta':rowTypes\[r\]/);
});
test('TAPES LEFT is the live number of surviving cassette enemies',()=>{
  assert.match(rt,/label\('TAPES LEFT'/);
  assert.match(rt,/g\.aliens\.filter\(a=>a\.alive\)\.length/);
  assert.doesNotMatch(rt,/WAVES LEFT/);
});
test('defence block drawable cells and shot collisions share the same destructible rectangles',()=>{
  assert.match(rt,/const starts=\[85,257,429\],cellW=6,cellH=6/);
  assert.match(rt,/g\.shields\.push\(\{x:sx\+col\*cellW,y:top\+r\*cellH,w:cellW,h:cellH,alive:true\}\)/);
  assert.match(rt,/if\(!s\.alive\)continue/);
  assert.match(rt,/s\.alive=false;p\.dead=true/);
  assert.match(rt,/for\(const cell of g\.shields\)if\(cell\.alive\)/);
});
test('one clean Tape Attack HUD and separate bottom control strip',()=>{
  assert.match(rt,/c\.fillText\('TAPE ATTACK',141,65/);
  assert.match(rt,/this\.\#alienDrawSidebar\(\);this\.\#drawMessage\(\)/);
  assert.match(ui,/tapeAttackPage/);
  assert.match(css,/\.droneGamePage\.tapeAttackPage \.droneGameTopControls/);
});
