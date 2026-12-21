'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fx=require('../../fxlab-phase1.js');
const old=x=>x<=.05 ? (.001+.249*Math.pow(x/.05,1.35)) : (.25+5*(x-.05));
test('Tremolo retains v3 speeds through 60% and extends smoothly to 20 Hz at maximum',()=>{
 for(const n of [0,1,5,10,25,35,50,60])assert.ok(Math.abs(fx.tremoloRateHz(n)-old(n/100))<1e-10,`lower rate ${n}`);
 assert.ok(fx.tremoloRateHz(75)>old(.75));
 assert.ok(fx.tremoloRateHz(90)>10);
 assert.ok(Math.abs(fx.tremoloRateHz(100)-20)<1e-10);
 for(let n=1;n<=1000;n++)assert.ok(fx.tremoloRateHz(n/10)>fx.tremoloRateHz((n-1)/10),`monotonic ${n}`);
});
test('Only FX Lab Tremolo maps its RATE to 20 Hz; square control smoothing remains intact',()=>{
 const root=path.resolve(__dirname,'../..');
 const fxsrc=fs.readFileSync(path.join(root,'fxlab-phase1.js'),'utf8');
 assert.match(fxsrc,/const rate=tremoloRateHz\(p\.RATE\)/);
 assert.match(fxsrc,/shape===2\?Math\.max\(6,Math\.min\(18,rate\*3\)\):1000/);
 for(const fname of ['fxlab-ce2-chorus-worklet.js','fxlab-vintage-phase-flange-worklet.js']){
   const src=fs.readFileSync(path.join(root,fname),'utf8');
   assert.match(src,/0\.25\+5\*\(/,fname);
   assert.doesNotMatch(src,/tremoloRateHz|20\s*Hz/,fname);
 }
});
