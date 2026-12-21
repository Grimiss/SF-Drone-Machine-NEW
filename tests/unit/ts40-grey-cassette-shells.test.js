const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.join(__dirname,'..','..');
const assets=path.join(root,'visual','drone-cassette-assets');
const script=fs.readFileSync(path.join(root,'visual','ts35-new-assets-assembly.js'),'utf8');
function dims(b){assert.equal(b.subarray(1,4).toString(),'PNG');return [b.readUInt32BE(16),b.readUInt32BE(20)];}
test('TS40 three supplied grey shells have common master canvas dimensions',()=>{
 for(const s of ['new','worn','degraded'])assert.deepEqual(dims(fs.readFileSync(path.join(assets,`shell-${s}.png`))),[1860,1176]);
});
test('TS40 does not change either reel asset or any C00-C09 label dimensions',()=>{
 for(const s of ['left','right'])assert.deepEqual(dims(fs.readFileSync(path.join(assets,`${s}-reel.png`))),[404,404]);
 for(let i=0;i<10;i++)assert.deepEqual(dims(fs.readFileSync(path.join(assets,`label-${String(i).padStart(2,'0')}.png`))),[1485,141]);
});
test('TS40 C00 suppresses label overlay and retains condition mapping',()=>{
 assert.match(script,/label\.setAttribute\('display',id===0\?'none':'inline'\)/);
 assert.match(script,/const condition=id=>id===0\?'new'/);
});
test('TS40 shell, labels and reels remain under one parent transform',()=>{
 assert.match(script,/const assembly=make\('g'/);
 assert.match(script,/\},assembly\)/);
 assert.match(script,/const shell=make\('image'/);
 assert.match(script,/const label=make\('image'/);
});
