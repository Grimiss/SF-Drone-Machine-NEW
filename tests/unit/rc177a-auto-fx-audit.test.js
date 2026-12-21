const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const ctx={};ctx.globalThis=ctx;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../auto-fx-engine.js'),'utf8'),ctx);
const Engine=ctx.SoundFactoryAutoFx.AutoFxEngine;
function generator(){let seed=120845;return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
test('RC177a count semantics retain all 5 Global Effects and smaller RND groups',()=>{
  const a=new Engine({settings:{countMode:'ALL'},read:()=>({items:[50,50,50,50,50],on:[true,true,true,true,true]}),apply:()=>{},random:generator()});
  assert.equal(a.count(),5);
  for(const n of ['1','2','3']){a.settings.countMode=n;assert.equal(a.count(),Number(n))}
  a.settings.countMode='RND';const counts=Array.from({length:1000},()=>a.count());
  assert(counts.every(n=>n>=1&&n<=5));assert(counts.filter(n=>n<=2).length>counts.filter(n=>n>=4).length);
});
test('RC177a donor target distribution retains rises, falls, and no runaway to one extreme',()=>{
  const rng=generator();
  const a=new Engine({settings:{countMode:'ALL'},read:()=>({items:[50,50,50,50,50],on:[true,true,true,true,true]}),apply:()=>{},random:rng});
  const names=['tremolo','delay','reverb','phaser','width'],baseline=Object.fromEntries(names.map(n=>[n,.5]));
  let sum=0,ups=0,downs=0,total=0;
  for(let i=0;i<10000;i++){for(const value of Object.values(a.targets(names,baseline,false))){sum+=value-.5;ups+=value>.5;downs+=value<.5;total++;assert(value>=0&&value<=1)}}
  // Mature algorithm deliberately contains Ebb and effect-focus reductions.
  assert(ups/total>.35&&downs/total>.35);
  assert(Math.abs(sum/total)<.14);
});
test('RC177a UI has exactly one active Auto Mix and Auto FX control set',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8'),js=fs.readFileSync(path.join(__dirname,'../../fourtrack-wireframe.js'),'utf8');
 assert.equal((html.match(/id="autoMixOn"/g)||[]).length,1);
 assert.equal((html.match(/class="automationRow"/g)||[]).length,1);
 assert.equal((html.match(/class="autoMixSidebar"/g)||[]).length,0);
 assert.match(js,/\.autoFxMount/);
 assert.doesNotMatch(js,/insertAdjacentElement\('afterend',autoFxControl\)/);
});
