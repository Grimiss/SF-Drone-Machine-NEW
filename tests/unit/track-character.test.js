const test=require('node:test');
const assert=require('node:assert/strict');
const dsp=require('../../track-character.js');

test('Mic and Speaker bypass are genuinely dry',()=>{
 const m=dsp.micParams(100,false),s=dsp.speakerParams(100,false);
 assert.equal(m.amount,0);assert.equal(m.dry,1);assert.equal(m.wet,0);
 assert.equal(s.amount,0);assert.equal(s.dry,1);assert.equal(s.wet,0);
});

test('parallel character uses equal-power dry/wet blending',()=>{
 const {dry,wet}=dsp.equalPower(.5);
 assert.ok(Math.abs(dry-Math.SQRT1_2)<1e-12);assert.ok(Math.abs(wet-Math.SQRT1_2)<1e-12);
});

test('Mic Character follows mature Loopbox filter/compression range',()=>{
 const lo=dsp.micParams(0,true),hi=dsp.micParams(100,true);
 assert.equal(lo.hp,80);assert.equal(hi.hp,200);assert.equal(lo.lp,10000);assert.equal(hi.lp,7000);
 assert.equal(lo.threshold,-16);assert.equal(hi.threshold,-26);assert.equal(lo.ratio,1.5);assert.equal(hi.ratio,4);
 assert.equal(hi.peakGain,3.5);assert.equal(hi.knee,12);assert.equal(hi.attack,.004);assert.equal(hi.release,.22);
});

test('Speaker Character restores filtering, presence and nonlinear drive range',()=>{
 const lo=dsp.speakerParams(0,true),hi=dsp.speakerParams(100,true);
 assert.equal(lo.hp,120);assert.equal(hi.hp,350);assert.equal(lo.lp,10000);assert.equal(hi.lp,5000);
 assert.equal(lo.peakFreq,1100);assert.equal(hi.peakGain,4);assert.equal(lo.drive,.05);assert.equal(hi.drive,.19);
});
