'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
// Exercise the actual intended control response; preserve extremely slow and fast ends.
const warp=x=>x<=.05 ? (.001+.249*Math.pow(x/.05,1.35)) : (.25+5*(x-.05));
test('FX Lab RATE covers useful frequencies across the entire control while preserving ultra-slow extreme',()=>{
 assert.equal(warp(0),.001); assert.equal(warp(1),5);
 assert.ok(warp(.01)>.02 && warp(.01)<.04); // long-cycle modulation remains selectable
 assert.ok(warp(.05)>.249 && warp(.05)<.251); // about four seconds/cycle
 assert.ok(warp(.25)>1.249 && warp(.25)<1.251);
 assert.ok(warp(.5)>2.499 && warp(.5)<2.501);
 assert.ok(warp(.75)>3.749 && warp(.75)<3.751);
 for(let i=1;i<=1000;i++) assert.ok(warp(i/1000)>warp((i-1)/1000));
 for(const file of ['fxlab-phase1.js','fxlab-ce2-chorus-worklet.js','fxlab-vintage-phase-flange-worklet.js']){
  const src=fs.readFileSync(path.join(root,file),'utf8');
  assert.match(src,/0\.249\*Math\.pow\(/,file);
  assert.match(src,/0\.25\+5\*\(/,file);
  assert.doesNotMatch(src,/4\.999\*Math\.pow\(/,file);
 }
});
test('square-wave tremolo has dedicated smoothed control-path filters without touching Global Tremolo',()=>{
 const src=fs.readFileSync(path.join(root,'fxlab-phase1.js'),'utf8');
 assert.match(src,/const edgeL=ctx\.createBiquadFilter\(\),edgeR=ctx\.createBiquadFilter\(\)/);
 assert.match(src,/lfoL\.connect\(edgeL\)\.connect\(lmod\)/);
 assert.match(src,/lfoR\.connect\(edgeR\)\.connect\(rmod\)/);
 assert.match(src,/shape===2\?Math\.max\(6,Math\.min\(18,rate\*3\)\):1000/);
 assert.match(src,/smooth\(edgeL\.frequency,edgeHz,ctx,\.018\)/);
});
