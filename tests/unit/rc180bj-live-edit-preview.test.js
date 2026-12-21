const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('fourtrack-wireframe.js','utf8');
const fn=src.slice(src.indexOf('function drawInlineEditedSourceWave('),src.indexOf('// RC180bi: map the physical playback-buffer'));
const editor=src.slice(src.indexOf('function drawInlineSourceEditor(){'),src.indexOf('function drawTosEditor(){'));
const moving=src.slice(src.indexOf('function drawWaveToCanvas('),src.indexOf('function clearTrackSourceOnly('));
test('RC180bj uses dedicated source-coordinate preview in inline EDIT',()=>{
 assert.match(editor,/drawInlineEditedSourceWave\(canvas,i,reg\)/);
 assert.match(fn,/const a=Math\.floor\(x\*duration\*sr\/w\)/);
 assert.doesNotMatch(fn,/tr\.reverse/);
});
test('RC180bj preserves original excluded PCM as dim reference',()=>{
 assert.match(fn,/active=sourceTime>=start&&sourceTime<stretchEnd/);
 assert.match(fn,/g\.globalAlpha=active\?1:\.25/);
 assert.match(fn,/if\(active\)\{/);
});
test('RC180bj source gain affects only active region',()=>{
 assert.match(fn,/const gain=Math\.pow\(10,db\/20\)/);
 assert.match(fn,/amp\*=gain\*envelope/);
 assert.match(fn,/if\(active\)\{/);
});
test('RC180bj fade curves use the existing exponential DSP semantics',()=>{
 assert.match(fn,/Math\.pow\(4,clamp\(Number\(tr\.fadeInCurve\)/);
 assert.match(fn,/Math\.pow\(4,clamp\(Number\(tr\.fadeOutCurve\)/);
 assert.match(fn,/Math\.pow\(Math\.max\(0,n\)\/Math\.max\(1,fi\),pi\)/);
 assert.match(fn,/Math\.pow\(Math\.max\(0,count-1-n\)\/Math\.max\(1,fo\),po\)/);
});
test('RC180bj preview cache tracks edit state but not playback position or REV',()=>{
 assert.match(fn,/const key=\[b,b\?\.length,b\?\.sampleRate,w,h,start,end,stretchPct,db,tr\.fadeInSeconds,tr\.fadeOutSeconds,tr\.fadeInCurve,tr\.fadeOutCurve\]/);
 assert.doesNotMatch(fn,/tr\.position|tr\.reverse|performance\.now|Date\.now/);
});
test('RC180bj leaves moving tape renderer and blue source play indicator independent',()=>{
 assert.match(moving,/const visualOffset=tr\.reverse&&!liveRec/);
 assert.match(src,/function updateTapeEditPlayPosition\(i\)/);
 assert.match(src,/const position=tapeEditPhysicalPlayPosition\(i\)/);
});
