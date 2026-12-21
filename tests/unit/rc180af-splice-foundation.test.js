const test=require('node:test');const assert=require('node:assert/strict');
const SF=require('../../splice-foundation.js');
function bad(n=48000,f=40){return Float32Array.from({length:n},(_,i)=>.6*Math.sin(2*Math.PI*f*i/48000+.6))}
function jump(a){return Math.abs(a[0]-a[a.length-1])}
for(const hz of [40,80])test(`exact-length ${hz}Hz bad boundary: clean continuity and determinism`,()=>{
 const a=bad(48000,hz+.43),orig=a.slice(),before=jump(a);assert.ok(before>.3);
 for(const len of [2,25,75,150]){const b=SF.clean([a],{sampleRate:48000,length:len})[0];assert.equal(b.length,a.length);assert.ok(jump(b)<1e-6);assert.deepEqual(b,SF.clean([a],{sampleRate:48000,length:len})[0]);assert.ok([...b].every(Number.isFinite));}
 assert.deepEqual(a,orig);
});
test('LENGTH affects only bounded region; no physical duration change',()=>{const a=bad(48000,41),short=SF.clean([a],{length:2})[0],long=SF.clean([a],{length:150})[0];assert.notDeepEqual(short,long);assert.equal(short.length,a.length);assert.equal(long.length,a.length);assert.equal(short[10000],a[10000]);assert.equal(long[10000],a[10000]);});
test('30s physical loop retains 20s literal zeros after 10s recording',()=>{const a=new Float32Array(1440000);a.set(bad(480000,42));const b=SF.clean([a],{sampleRate:48000,length:150,occupiedSamples:480000})[0];assert.equal(b.length,1440000);assert.ok(b.subarray(480000).every(x=>x===0));assert.ok(b[0]===0);assert.equal(b[500000],0);assert.equal(b[800000],0);});
test('stereo independent amplitudes same sample alignment, no collapse',()=>{const l=bad(48000,80),r=bad(48000,43);const [a,b]=SF.clean([l,r],{length:100});assert.equal(a.length,b.length);assert.notDeepEqual(a,b);assert.equal(jump(a),0);assert.equal(jump(b),0);});
test('physical and audible models differ at 0.5x and match at 1x',()=>{const n=480000,c=SF.config({length:100});assert.equal(SF.windowSamples(n,48000,c,1),4800);assert.equal(SF.windowSamples(n,48000,{...c,lengthMode:'audible'},.5),2400);assert.equal(SF.windowSamples(n,48000,c,.5),4800);});
test('transient mid-loop outside splice region untouched',()=>{const a=new Float32Array(48000);a[24000]=1;const b=SF.clean([a],{length:150})[0];assert.equal(b[24000],1);assert.equal(b.filter(x=>x!==0).length,1);});
test('min loop clamps region; deterministic seed',()=>{let a=new Float32Array(100);assert.ok(SF.windowSamples(a.length,48000,SF.config({length:200}))<=10);assert.equal(SF.seedFrom([a],2),SF.seedFrom([a],2));});
