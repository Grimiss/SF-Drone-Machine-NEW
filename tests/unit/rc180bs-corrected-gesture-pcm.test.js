const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {stretch}=require('../../source-stretch');
const js=fs.readFileSync('fourtrack-wireframe.js','utf8');
function mixed(n,sr=16000){return Float32Array.from({length:n},(_,i)=>.4*Math.sin(i*2*Math.PI*180/sr)+.2*Math.sin(i*2*Math.PI*371/sr)+.08*Math.sin(i*2*Math.PI*781/sr))}
for(const ratio of [.5,1.35,1.5,2])test(`corrected WSOLA ${ratio}: PCM finite, bounded, no solid constant tail`,()=>{
 const input=mixed(16000),before=input.slice(),out=stretch([input],ratio,16000)[0];
 assert.equal(out.length,Math.round(input.length*ratio));assert.deepEqual(input,before);
 let sourcePeak=0,peak=0;for(const x of input)sourcePeak=Math.max(sourcePeak,Math.abs(x));
 for(const x of out){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x))}
 assert.ok(peak<=sourcePeak*1.02,`amplitude ${peak} vs ${sourcePeak}`);
 const tail=out.subarray(Math.floor(out.length*.9));let changes=0;for(let i=1;i<tail.length;i++)if(Math.abs(tail[i]-tail[i-1])>1e-4)changes++;
 assert.ok(changes>tail.length*.2,`constant/repeated tail ${changes}/${tail.length}`);
});
test('WSOLA rejects nonfinite original PCM instead of hiding a corrupt tail',()=>{
 const x=mixed(2048);x[128]=NaN;assert.throws(()=>stretch([x],1.5,16000),/Invalid source PCM/);
});
test('ALT END is separate from normal trim and commits only after pointer release',()=>{
 assert.match(js,/kind:kind==='end'&&e.altKey\?'stretch':kind/);
 assert.match(js,/if\(drag.kind==='stretch'\).*tosEditorStretchPreview=/);
 assert.match(js,/if\(kind==='stretch'&&tosEditTrack===i\)/);
 assert.match(js,/tr\.stretchPercent=preview;const grew=extendPolyloopForStretch\(i,preview\);tapeEditChanged\(i,editBefore\)/);
 assert.match(js,/\/\* Source bounds do not resize physical Polyloop tape\. \*\//);
});
test('stretch visual preview is distinct from the committed derived PCM',()=>{
 assert.match(js,/tosEditorStretchPreview==null&&stretchPct!==100\?derivedSourceMaterial/);
 assert.match(js,/const displayStretch=tosEditorStretchPreview\?\?state.tracks\[i\].stretchPercent\?\?100/);
 assert.match(js,/if\(ratio===1\)return \{source,bounds:selectedSourceBounds/);
});
