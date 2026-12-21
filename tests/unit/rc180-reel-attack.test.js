const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base=path.resolve(__dirname,'../..');
const source=fs.readFileSync(path.join(base,'drone-games-runtime.js'),'utf8');
function runtime(){
 const drawings=[];
 const ctx=new Proxy({}, {get:(target,k)=>target[k]??(typeof k==='string'?()=>{}:undefined),set:(t,k,v)=>{t[k]=v;return true;}});
 const fakeImage=class {set src(v){this._src=v;}get complete(){return false}get naturalWidth(){return 0}};
 const window={};vm.runInNewContext(source,{window,Image:fakeImage,document:{fonts:{load:()=>Promise.resolve()}},setTimeout:()=>0,clearTimeout:()=>{},requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},performance:{now:()=>0},Math}, {filename:'drone-games-runtime.js'});
 const events=[];
 const game=new window.DroneMatureGameRuntime({store:{getState:()=>({frs:'focus'})},onGameEvent:e=>events.push(e)});
 game.attach('mushroom',{getContext:()=>ctx});
 return {game,events};
}
test('Reel Attack forms six shuffled rows with exactly six reels in each RGBYCM colour',()=>{
 const {game}=runtime(),r=game.game.reels;assert.equal(r.length,36);assert.equal(game.game.width,760);assert.equal(game.game.height,570);
 for(const colour of ['red','green','blue','yellow','cyan','magenta'])assert.equal(r.filter(x=>x.color===colour).length,6);
 for(let i=0;i<6;i++)assert.equal(r.filter(x=>x.row===i).length,6);
 assert(r.every(x=>x.alive&&x.mode==='formation'));
});
test('Game 3 keeps one configurable projectile and one 3000-point bonus life',()=>{
 const {game}=runtime();assert.equal(game.game.maxPlayerShots,1);assert.equal(game.game.lives,3);
 assert.match(source,/wasDiving\?60:30/);assert.match(source,/!g.extraLifeAwarded&&g.score>=3000/);
 assert.match(source,/if\(!this.demoMode&&this.keys.fire&&!g.bullet\)/);
});
test('Reel Attack keeps existing game slot/input, uses common 4:3 graphics and shared event callback',()=>{
 const ui=fs.readFileSync(path.join(base,'drone-games.js'),'utf8');
 assert.match(ui,/NEW WAVE/);assert.match(ui,/this.gameId==='mushroom'/);
 assert.match(source,/#reelDraw\(\)/);assert.match(source,/#emitGameEvent\('colour-event'/);
 assert.match(ui,/window.addEventListener\('keydown',this.keyDown,true\)/);
 assert.match(ui,/if\(this.loadScreens&&id!=='mushroom'\)/);
});
